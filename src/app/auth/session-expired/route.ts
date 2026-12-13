import { cookies } from "next/headers";
import { type NextRequest, NextResponse } from "next/server";
import { AUTH_SESSION_COOKIE_NAME } from "@/lib/auth/cookie";
import {
  getSafeReturnToPath,
  LOGIN_REASON_PARAM,
  LOGIN_REASON_SESSION_EXPIRED,
  LOGIN_RETURN_TO_PARAM,
} from "@/lib/auth/redirects";

export async function GET(request: NextRequest) {
  const cookieStore = await cookies();

  cookieStore.set(AUTH_SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    maxAge: 0,
    path: "/",
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });

  const loginUrl = new URL("/auth/masuk", request.url);
  const returnTo = getSafeReturnToPath(
    request.nextUrl.searchParams.get(LOGIN_RETURN_TO_PARAM),
  );

  loginUrl.searchParams.set(LOGIN_REASON_PARAM, LOGIN_REASON_SESSION_EXPIRED);

  if (returnTo) {
    loginUrl.searchParams.set(LOGIN_RETURN_TO_PARAM, returnTo);
  }

  return NextResponse.redirect(loginUrl);
}
