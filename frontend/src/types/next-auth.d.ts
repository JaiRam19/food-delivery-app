import "next-auth";
import "next-auth/jwt";

declare module "next-auth" {
  interface Session {
    roles: string[];
    error?: string;
    user?: {
      name?: string | null;
      email?: string | null;
      image?: string | null;
      username?: string;
    };
  }
}

declare module "next-auth/jwt" {
  /** Kept small on purpose: Keycloak tokens live in the server-side tokenStore, keyed by sid. */
  interface JWT {
    sid?: string;
    roles?: string[];
    error?: string;
  }
}
