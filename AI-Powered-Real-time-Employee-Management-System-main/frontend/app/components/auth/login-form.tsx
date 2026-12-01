
import { useState, type FormEvent } from "react";
import {
  AlertCircle,
  Eye,
  EyeOff,
  LoaderCircle,
  LogIn,
  Shield,
  Users,
  UserRound,
  Sparkles,
} from "lucide-react";
import { useNavigate } from "react-router";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  useLogin,
  useVerify2faLogin,
} from "@/hooks/use-auth";
import { getErrorMessage } from "@/lib/api";

type MfaChallenge = {
  tempToken: string;
  setupRequired: boolean;
  qrCodeDataUrl?: string;
};

export function LoginForm() {
  const login = useLogin();
  const verify2fa = useVerify2faLogin();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [challenge, setChallenge] = useState<MfaChallenge | null>(null);
  const [verificationCode, setVerificationCode] = useState("");

  const emailInvalid = submitted && email.trim() === "";
  const passwordInvalid = submitted && password === "";

  function handleLoginSuccess(result: {
    user?: unknown;
    mfaSetupRequired?: boolean;
    mfaRequired?: boolean;
    tempToken?: string;
    qrCodeDataUrl?: string;
  }) {
    if (result.user) {
      navigate("/dashboard");
      return;
    }

    if (
      (result.mfaSetupRequired || result.mfaRequired) &&
      result.tempToken
    ) {
      setChallenge({
        tempToken: result.tempToken,
        setupRequired: Boolean(result.mfaSetupRequired),
        qrCodeDataUrl: result.qrCodeDataUrl,
      });
      return;
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);

    if (!email.trim() || !password) return;

    login.mutate(
      { email: email.trim(), password },
      {
        onSuccess: handleLoginSuccess,
      },
    );
  }

  function handleQuickLogin(demoEmail: string, demoPass: string) {
    setEmail(demoEmail);
    setPassword(demoPass);
    setSubmitted(false);

    login.mutate(
      { email: demoEmail, password: demoPass },
      {
        onSuccess: handleLoginSuccess,
      },
    );
  }

  function handleVerify(event: FormEvent) {
    event.preventDefault();

    if (!challenge || !/^\d{6}$/.test(verificationCode)) return;

    verify2fa.mutate(
      {
        tempToken: challenge.tempToken,
        code: verificationCode,
      },
      {
        onSuccess: () => navigate("/dashboard"),
      },
    );
  }

  const isPending = login.isPending || verify2fa.isPending;

  if (challenge) {
    return (
      <div className="space-y-5">
        <div className="text-center space-y-2">
          <Shield className="mx-auto size-10 text-primary" />
          <h2 className="text-xl font-semibold">
            {challenge.setupRequired
              ? "Set up Two-Factor Authentication"
              : "Two-Factor Authentication"}
          </h2>
          <p className="text-sm text-muted-foreground">
            {challenge.setupRequired
              ? "Scan this QR code using your authenticator app."
              : "Enter the six-digit code from your authenticator app."}
          </p>
        </div>

        {challenge.setupRequired && challenge.qrCodeDataUrl && (
          <div className="flex flex-col items-center gap-3">
            <img
              src={challenge.qrCodeDataUrl}
              alt="Two-factor authentication QR code"
              className="w-52 h-52 rounded-lg border p-2"
            />
            <p className="text-xs text-center text-muted-foreground">
              After scanning, enter the six-digit code shown in your
              authenticator app.
            </p>
          </div>
        )}

        {challenge.setupRequired && !challenge.qrCodeDataUrl && (
          <Alert variant="destructive">
            <AlertCircle className="size-4" />
            <AlertDescription>
              The QR code could not be loaded. Please sign in again.
            </AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleVerify} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="verification-code">
              Six-digit verification code
            </Label>
            <Input
              id="verification-code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="123456"
              maxLength={6}
              value={verificationCode}
              onChange={(event) =>
                setVerificationCode(
                  event.target.value.replace(/\D/g, "").slice(0, 6),
                )
              }
            />
          </div>

          {verify2fa.isError && (
            <Alert variant="destructive">
              <AlertCircle className="size-4" />
              <AlertTitle>Verification failed</AlertTitle>
              <AlertDescription>
                {getErrorMessage(verify2fa.error)}
              </AlertDescription>
            </Alert>
          )}

          <Button
            type="submit"
            className="w-full"
            disabled={
              isPending ||
              verificationCode.length !== 6 ||
              (challenge.setupRequired && !challenge.qrCodeDataUrl)
            }
          >
            {isPending && <LoaderCircle className="animate-spin" />}
            Verify and continue
          </Button>

          <Button
            type="button"
            variant="outline"
            className="w-full"
            disabled={isPending}
            onClick={() => {
              setChallenge(null);
              setVerificationCode("");
            }}
          >
            Back to login
          </Button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="login-email">Email</Label>
          <Input
            id="login-email"
            type="email"
            placeholder="you@company.com"
            autoComplete="email"
            autoFocus
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={emailInvalid}
            aria-describedby={emailInvalid ? "login-email-error" : undefined}
          />
          {emailInvalid && (
            <p id="login-email-error" className="text-xs text-destructive">
              Email is required.
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="login-password">Password</Label>
            <p className="text-xs text-muted-foreground">
              Provided by your administrator
            </p>
          </div>
          <div className="relative">
            <Input
              id="login-password"
              type={showPassword ? "text" : "password"}
              placeholder="••••••••"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              aria-invalid={passwordInvalid}
              aria-describedby={
                passwordInvalid ? "login-password-error" : undefined
              }
              className="pr-9"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute top-1/2 right-1 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              {showPassword ? <EyeOff /> : <Eye />}
            </Button>
          </div>
          {passwordInvalid && (
            <p id="login-password-error" className="text-xs text-destructive">
              Password is required.
            </p>
          )}
        </div>

        {login.isError && (
          <Alert variant="destructive">
            <AlertCircle className="size-4" />
            <AlertTitle>Sign-in failed</AlertTitle>
            <AlertDescription>
              {getErrorMessage(login.error)}
            </AlertDescription>
          </Alert>
        )}

        <Button
          type="submit"
          className="w-full font-medium"
          disabled={isPending}
        >
          {login.isPending ? (
            <LoaderCircle className="animate-spin" />
          ) : (
            <LogIn />
          )}
          {login.isPending ? "Signing in…" : "Sign in"}
        </Button>
      </form>

      <div className="relative border-t pt-5">
        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
          <Sparkles className="size-3.5 text-primary" />
          <span>1-Click Demo Accounts</span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isPending}
            onClick={() =>
              handleQuickLogin("zainmurtazaadmin@gmail.com", "zainmurtazaadmin")
            }
            className="flex flex-col items-center justify-center h-auto py-2.5 px-2 text-center text-xs"
          >
            <Shield className="size-4 text-emerald-600 mb-1" />
            <span className="font-semibold text-foreground">Admin</span>
            <span className="text-[10px] text-muted-foreground">Zain M.</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isPending}
            onClick={() =>
              handleQuickLogin("sarah.chen@company.com", "zainmurtazaadmin")
            }
            className="flex flex-col items-center justify-center h-auto py-2.5 px-2 text-center text-xs"
          >
            <Users className="size-4 text-blue-600 mb-1" />
            <span className="font-semibold text-foreground">Dept Head</span>
            <span className="text-[10px] text-muted-foreground">Sarah C.</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isPending}
            onClick={() => handleQuickLogin("hamza@gmail.com", "zainmurtazaadmin")}
            className="flex flex-col items-center justify-center h-auto py-2.5 px-2 text-center text-xs"
          >
            <UserRound className="size-4 text-purple-600 mb-1" />
            <span className="font-semibold text-foreground">Employee</span>
            <span className="text-[10px] text-muted-foreground">Hamza T.</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
