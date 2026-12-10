<#
  Start / stop / restart the food-delivery Spring Boot services and the frontend.

  .\svc.ps1 status                       # what's running, on which port
  .\svc.ps1 start   product              # build + start one service (short names work)
  .\svc.ps1 stop    product
  .\svc.ps1 restart product              # stop + rebuild + start (use after code changes)
  .\svc.ps1 start   all                  # everything, in the right order
  .\svc.ps1 stop    all
  .\svc.ps1 logs    product              # follow the console output
  .\svc.ps1 restart product -NoBuild     # skip the Maven build

  Console output -> logs\console\<service>.out   JSON logs (Splunk) -> logs\<SERVICE>.log
  First run blocked? Run once:  Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
#>
param(
    [Parameter(Position = 0)][ValidateSet('start', 'stop', 'restart', 'status', 'logs')][string]$Action = 'status',
    [Parameter(Position = 1)][string]$Name = 'all',
    [switch]$NoBuild
)

$Root = $PSScriptRoot
$ConsoleDir = Join-Path $Root 'logs\console'
New-Item -ItemType Directory -Force $ConsoleDir | Out-Null
$env:LOG_DIR = Join-Path $Root 'logs'   # where services write JSON logs for Splunk

# start order matters: registry first, gateway after the services, frontend last
$Services = [ordered]@{
    'service-registry'  = 8761
    'auth-service'      = 8086
    'user-service'      = 8081
    'address-service'   = 8084
    'product-service'   = 8083
    'order-service'     = 8082
    'analytics-service' = 8085
    'api-gateway'       = 8080
    'frontend'          = 3001
}
$Aliases = @{ registry = 'service-registry'; eureka = 'service-registry'; auth = 'auth-service'; user = 'user-service'
    address = 'address-service'; product = 'product-service'; order = 'order-service'; analytics = 'analytics-service'
    gateway = 'api-gateway'; ui = 'frontend'; web = 'frontend' }

function Resolve-Names([string]$n) {
    if ($n -eq 'all') { return @($Services.Keys) }
    if ($Aliases.ContainsKey($n)) { $n = $Aliases[$n] }
    if (-not $Services.Contains($n)) { throw "Unknown service '$n'. Use one of: $($Services.Keys -join ', ') or all" }
    return @($n)
}

function Get-PortPid([int]$port) {
    (Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1).OwningProcess
}

function Stop-Svc([string]$svc) {
    $port = $Services[$svc]
    $procId = Get-PortPid $port
    if (-not $procId) { Write-Host "  $svc is not running" -ForegroundColor DarkGray; return }
    # /T also stops the parent tree (npm -> node, mvn -> java)
    taskkill /PID $procId /T /F | Out-Null
    Write-Host "  stopped $svc (pid $procId, port $port)" -ForegroundColor Yellow
}

function Build-Svc([string]$svc) {
    if ($NoBuild) { return }
    Write-Host "  building $svc ..." -ForegroundColor Cyan
    Push-Location $Root
    try {
        if ($svc -eq 'frontend') { Push-Location frontend; npm run build | Out-Null; $ok = $?; Pop-Location }
        else { mvn -q -B install -DskipTests -pl $svc -am | Out-Null; $ok = $? }
        if (-not $ok) { throw "build of $svc failed - run it by hand to see the error" }
    } finally { Pop-Location }
}

function Start-Svc([string]$svc) {
    $port = $Services[$svc]
    if (Get-PortPid $port) { Write-Host "  $svc already running on $port" -ForegroundColor DarkGray; return }
    Build-Svc $svc
    $out = Join-Path $ConsoleDir "$svc.out"
    $err = Join-Path $ConsoleDir "$svc.err"
    if ($svc -eq 'frontend') {
        Start-Process cmd -ArgumentList '/c', 'npm run start' -WorkingDirectory (Join-Path $Root 'frontend') `
            -RedirectStandardOutput $out -RedirectStandardError $err -WindowStyle Hidden
    } elseif ($svc -eq 'order-service') {
        # order-service has no spring-boot-maven-plugin in its pom, so no runnable jar -> run through Maven
        Start-Process cmd -ArgumentList '/c', 'mvn -q -B org.springframework.boot:spring-boot-maven-plugin:3.5.5:run' `
            -WorkingDirectory (Join-Path $Root 'order-service') -RedirectStandardOutput $out -RedirectStandardError $err -WindowStyle Hidden
    } else {
        $jar = Get-ChildItem (Join-Path $Root "$svc\target") -Filter "$svc-*.jar" | Where-Object { $_.Name -notmatch 'plain|sources' } | Select-Object -First 1
        if (-not $jar) { throw "no jar for $svc - run without -NoBuild" }
        Start-Process java -ArgumentList '-jar', $jar.FullName -WorkingDirectory $Root `
            -RedirectStandardOutput $out -RedirectStandardError $err -WindowStyle Hidden
    }
    Write-Host "  starting $svc on port $port ..." -NoNewline
    for ($i = 0; $i -lt 90; $i++) {
        if (Get-PortPid $port) { Write-Host " up ($([int]($i * 2))s)" -ForegroundColor Green; return }
        Start-Sleep 2
    }
    Write-Host " not up after 3 min - check: .\svc.ps1 logs $svc" -ForegroundColor Red
}

$names = Resolve-Names $Name
switch ($Action) {
    'status' {
        foreach ($s in $Services.Keys) {
            $procId = Get-PortPid $Services[$s]
            if ($procId) { Write-Host ("  {0,-18} UP    port {1,-5} pid {2}" -f $s, $Services[$s], $procId) -ForegroundColor Green }
            else { Write-Host ("  {0,-18} DOWN  port {1}" -f $s, $Services[$s]) -ForegroundColor DarkGray }
        }
    }
    'stop' { $rev = @($names); [array]::Reverse($rev); foreach ($s in $rev) { Stop-Svc $s } }
    'start' { foreach ($s in $names) { Start-Svc $s } }
    'restart' {
        $rev = @($names); [array]::Reverse($rev); foreach ($s in $rev) { Stop-Svc $s }
        Start-Sleep 2
        foreach ($s in $names) { Start-Svc $s }
    }
    'logs' { Get-Content (Join-Path $ConsoleDir "$($names[0]).out") -Wait -Tail 50 }
}
