export interface Session {
  userId: string;
  email?: string;
  /** Epoch milliseconds. */
  expiresAt: number;
}

export interface LoginCredentials {
  password: string;
}

/** Thrown by verifyLogin when ADMIN_PASSWORD_HASH / SESSION_SECRET aren't set up yet. */
export class AuthNotConfiguredError extends Error {
  constructor(message = "Admin auth is not configured. Run `npm run admin:setup`.") {
    super(message);
    this.name = "AuthNotConfiguredError";
  }
}

/**
 * The only interface admin pages and middleware are allowed to talk to.
 * Today it's backed by a local password + signed cookie session
 * (local-auth.ts); a Supabase Auth implementation will be dropped in
 * later behind this same interface. Never import local-auth.ts directly
 * outside this directory.
 */
export interface Auth {
  /** Returns a new session on success, null on a wrong password. Throws AuthNotConfiguredError if not set up. */
  verifyLogin(credentials: LoginCredentials): Promise<Session | null>;
  createSessionToken(session: Session): Promise<string>;
  /** Returns the session if the token's signature and expiry are valid, otherwise null. */
  readSession(token: string): Promise<Session | null>;
}
