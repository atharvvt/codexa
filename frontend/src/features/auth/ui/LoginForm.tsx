"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLogin } from "@/features/auth/application/useLogin";
import { PasswordInput } from "@/features/auth/ui/PasswordInput";
import { Button } from "@/shared/ui/Button";
import { Input } from "@/shared/ui/Input";
import { ErrorState } from "@/shared/ui/ErrorState";

export function LoginForm() {
  const router = useRouter();
  const { login, error, isPending } = useLogin();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    try {
      await login({ email: email.trim(), password });
      router.push("/projects");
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
    </form>
  );
}
