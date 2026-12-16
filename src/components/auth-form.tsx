"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, LockKeyhole, ShieldAlert } from "lucide-react";
import { Github, Logo } from "./brand";
import { NetworkVisual } from "./network-visual";
import { LoadingIndicator } from "./loading-state";

export function AuthPage({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [pending, setPending] = useState(false);
  const isLogin = mode === "login";
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setPending(true);
    try {
      const response = await fetch(
        `/api/auth/${isLogin ? "sign-in" : "sign-up"}/email`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
              isLogin
                ? { email, password, callbackURL: "/account" }
                : { name, email, password, callbackURL: "/onboarding" },
          ),
        },
      );
      const payload = await response.json().catch(() => ({}));
      if (!response.ok)
        throw new Error(
          payload.message ||
            payload.error?.message ||
            "We couldn’t complete that request. Please try again.",
        );
      if (isLogin) { router.push("/account"); router.refresh(); }
      else setSuccess("Check your email for a verification link. After confirming it, sign in to finish your profile.");
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setPending(false);
    }
  }
  async function oauth(provider: "github" | "google") {
    setError("");
    setPending(true);
    try {
      const response = await fetch("/api/auth/sign-in/social", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider, callbackURL: "/account" }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok)
        throw new Error(
          payload.message ||
            payload.error?.message ||
            `${provider} sign-in could not start. Please try again.`,
        );
      if (payload.url) window.location.assign(payload.url);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Social sign-in could not start.",
      );
    } finally {
      setPending(false);
    }
  }
  return (
    <main className="auth-page">
      <section className="auth-art">
        <Logo />
        <div>
          <div className="auth-art-copy">
            <span className="section-kicker">
              A GLOBAL NETWORK FOR PEOPLE WHO BUILD
            </span>
            <h1>
              Someone out there
              <br />
              is ready to build <span>with you.</span>
            </h1>
            <p>
              Find the teammate who gets your idea. The creator who complements
              your craft. The people who make the impossible feel a little more
              possible.
            </p>
          </div>
          <NetworkVisual />
        </div>
        <span className="auth-art-footer">
          BUILD. CONNECT. CREATE. &nbsp; · &nbsp; DEVNATIC
        </span>
      </section>
      <section className="auth-side">
        <div className="auth-form-wrap">
          <div className="mobile-auth-brand">
            <Logo small />
          </div>
          <span className="section-kicker">
            {isLogin ? "GOOD TO HAVE YOU BACK" : "YOUR PEOPLE ARE HERE"}
          </span>
          <h1>{isLogin ? "Welcome back." : "Find your people."}</h1>
          <p>
            {isLogin
              ? "Pick up where the good work left off."
              : "Create your account and find your next collaborator."}
          </p>
          <form onSubmit={submit}>
            <div className="auth-fields">
              {!isLogin && (
                <div className="form-field">
                  <label htmlFor="name">Full name</label>
                  <input
                    id="name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Your name"
                    autoComplete="name"
                    required
                    minLength={2}
                    maxLength={80}
                  />
                </div>
              )}
              <div className="form-field">
                <label htmlFor="email">Email</label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                  maxLength={254}
                />
              </div>
              <div className="form-field">
                <label htmlFor="password">Password</label>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="At least 8 characters"
                  autoComplete={isLogin ? "current-password" : "new-password"}
                  required
                  minLength={8}
                  maxLength={128}
                />
              </div>
            </div>
            <button
              className="button button-white"
              type="submit"
              disabled={pending}
            >
              {pending
                ? <><LoadingIndicator className="loading-indicator-inline"/>One moment...</>
                : isLogin
                  ? "Log in"
                  : "Create account"}{" "}
              {!pending && <ArrowRight size={15} />}
            </button>
          {error && (
              <div className="auth-error" role="alert">
                {error.includes("not configured") ||
                error.includes("DATABASE_URL") ||
                error.includes("BETTER_AUTH")
                  ? "Authentication needs server configuration before this account action can run. Add the required environment values from .env.example and try again."
                  : error}
              </div>
          )}
          {success && <div className="auth-success" role="status">{success}</div>}
          </form>
          <div className="auth-divider">OR CONTINUE WITH</div>
          <div className="oauth-actions">
            <button
              type="button"
              onClick={() => oauth("github")}
              disabled={pending}
            >
              <Github size={15} /> GitHub
            </button>
            <button
              type="button"
              onClick={() => oauth("google")}
              disabled={pending}
            >
              <span className="google-mark">G</span> Google
            </button>
          </div>
          <div className="auth-bottom">
            {isLogin ? (
              <>
                New to Devnatic? <Link href="/register">Create an account</Link> · <Link href="/forgot-password">Reset password</Link>
              </>
            ) : (
              <>
                Already have an account? <Link href="/login">Log in</Link>
              </>
            )}
          </div>
          <div className="auth-disclaimer">
            <LockKeyhole size={12} />
            {isLogin
              ? "Use your email password or a linked Google account to return to the same profile."
              : "You choose whether your profile appears in member discovery."}
          </div>
          <div className="auth-note">
            <ShieldAlert size={12} />{" "}
            {isLogin
              ? "Joined with Google first? Use Reset password to add an email password."
              : "Verify your email before signing in with Google to link both methods to one account."}
          </div>
        </div>
      </section>
    </main>
  );
}
