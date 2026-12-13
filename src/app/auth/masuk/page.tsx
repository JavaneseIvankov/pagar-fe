import { AuthContentLayout } from "@/components/auth/auth-content-layout";
import { LoginForm } from "@/components/auth/login-form";
import {
  getSafeReturnToPath,
  LOGIN_REASON_PARAM,
  LOGIN_REASON_SESSION_EXPIRED,
  LOGIN_RETURN_TO_PARAM,
} from "@/lib/auth/redirects";

interface LoginPageProps {
  searchParams: Promise<{
    reason?: string | string[];
    returnTo?: string | string[];
  }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const resolvedSearchParams = await searchParams;
  const rawReturnTo = resolvedSearchParams[LOGIN_RETURN_TO_PARAM];
  const safeReturnTo = Array.isArray(rawReturnTo)
    ? null
    : getSafeReturnToPath(rawReturnTo);
  const sessionExpired =
    resolvedSearchParams[LOGIN_REASON_PARAM] === LOGIN_REASON_SESSION_EXPIRED;

  return (
    <AuthContentLayout>
      <LoginForm
        notice={
          sessionExpired
            ? "session-expired"
            : safeReturnTo !== null
              ? "auth-required"
              : null
        }
        returnTo={safeReturnTo}
      />
    </AuthContentLayout>
  );
}
