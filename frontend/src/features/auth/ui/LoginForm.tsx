"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useLogin } from "@/features/auth/application/useLogin";
import { GitHubAuthButton } from "@/features/auth/ui/GitHubAuthButton";
import { PasswordInput } from "@/features/auth/ui/PasswordInput";
import { Button } from "@/shared/ui/Button";
import { Input } from "@/shared/ui/Input";
import { ErrorState } from "@/shared/ui/ErrorState";

/** Only same-origin paths, so `?next=` cannot redirect off-site. */
function safeNext(value: string | null): string {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : "/projects";
}

export function LoginForm() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const { login, error, isPending } = useLogin();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    try {
      await login({ email: email.trim(), password });
      router.push(next);
    } catch {
      // useLogin exposes the message via `error`
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex w-full flex-col gap-3">
      <Input
        type="email"
        placeholder="Email"
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
      />
      <PasswordInput
        placeholder="Password"
        autoComplete="current-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        required
        minLength={8}
      />
      {error ? <ErrorState title="Could not sign in" description={error} /> : null}
      <Button type="submit" disabled={isPending}>
        {isPending ? "Signing in…" : "Sign in"}
      </Button>
      <div className="relative my-1 text-center text-xs text-muted">
        <span className="bg-bg px-2">or</span>
      </div>
      <GitHubAuthButton next={next} />
    </form>
  );
}
