export function Footer() {
  return (
    <footer className="mt-24 border-t border-royal-100 bg-white">
      <div className="container-page flex flex-col items-center justify-between gap-3 py-8 text-sm text-slate-500 sm:flex-row">
        <p>
          <span className="font-bold text-royal-800">CodeWave<span className="text-peach-500">Eats</span></span> · Spring Boot
          microservices + Next.js learning project
        </p>
        <p className="font-mono text-xs">gateway · eureka · keycloak · kafka · zipkin · prometheus</p>
      </div>
    </footer>
  );
}
