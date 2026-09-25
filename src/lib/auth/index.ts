import { localAuth } from "./local-auth";
import type { Auth } from "./types";

export type { Auth, LoginCredentials, Session } from "./types";
export { AuthNotConfiguredError } from "./types";

export const auth: Auth = localAuth;
