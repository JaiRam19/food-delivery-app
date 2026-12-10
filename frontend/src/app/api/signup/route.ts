/**
 * Sign-up: creates the user in Keycloak via the Admin REST API.
 *
 * The Next.js server authenticates as the food-app-web client's *service account* (client_credentials grant),
 * which has only the realm-management "manage-users" / "view-users" roles. New users automatically get the
 * realm's default roles (default-roles-jairam1 = ROLE_USER, READ_PRIVILEGE and the product data roles).
 * After this, the browser signs in with the same email/password and creates the user-service profile.
 */
const issuer = process.env.KEYCLOAK_ISSUER!; // http://host/realms/<realm>
const adminBase = issuer.replace("/realms/", "/admin/realms/");

interface SignupBody {
  firstName?: string;
  lastName?: string;
  email?: string;
  phoneNumber?: string;
  password?: string;
}

const bad = (message: string, status = 400) => Response.json({ message }, { status });

async function serviceAccountToken(): Promise<string> {
  const res = await fetch(`${issuer}/protocol/openid-connect/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: process.env.KEYCLOAK_CLIENT_ID!,
      client_secret: process.env.KEYCLOAK_CLIENT_SECRET!,
    }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`service account login failed (${res.status})`);
  return (await res.json()).access_token;
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as SignupBody;
  const firstName = body.firstName?.trim() ?? "";
  const lastName = body.lastName?.trim() ?? "";
  const email = body.email?.trim().toLowerCase() ?? "";
  const phoneNumber = body.phoneNumber?.trim() ?? "";
  const password = body.password ?? "";

  // validate on the server too - the browser can be bypassed
  if (!firstName || !lastName) return bad("Please enter your first and last name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return bad("Please enter a valid email address.");
  // the phone number is stored in user-service (profile), not in Keycloak; validated here for a clear error
  if (!/^[0-9+ ]{8,15}$/.test(phoneNumber)) return bad("Please enter a valid phone number.");
  if (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password))
    return bad("Password must be at least 8 characters and contain a letter and a number.");

  let token: string;
  try {
    token = await serviceAccountToken();
  } catch {
    return bad("Sign-up is unavailable right now. Is Keycloak running?", 503);
  }

  const res = await fetch(`${adminBase}/users`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      username: email, // users can sign in with their email (or this username, which is the same)
      email,
      firstName,
      lastName,
      enabled: true,
      emailVerified: true, // no mail server locally; in production you'd send a verification email
      credentials: [{ type: "password", value: password, temporary: false }],
    }),
    cache: "no-store",
  });

  if (res.status === 201) return Response.json({ ok: true }, { status: 201 });
  if (res.status === 409) return bad("An account with this email already exists. Try signing in.", 409);
  const err = await res.json().catch(() => ({}));
  // e.g. Keycloak password policy violations come back as 400 with errorMessage
  return bad(err.errorMessage ?? err.error_description ?? "Couldn't create the account.", res.status >= 500 ? 502 : 400);
}
