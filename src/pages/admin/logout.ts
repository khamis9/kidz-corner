import type { APIRoute } from "astro";
import { SESSION_COOKIE_NAME } from "../../lib/auth/cookie";

export const POST: APIRoute = ({ cookies, redirect }) => {
  cookies.delete(SESSION_COOKIE_NAME, { path: "/" });
  return redirect("/admin/login");
};
