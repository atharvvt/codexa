"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authApi } from "@/features/auth/data/authApi";
import { useAuth } from "@/features/auth/application/AuthProvider";
import { GitHubAuthButton } from "@/features/auth/ui/GitHubAuthButton";
import { PasswordInput } from "@/features/auth/ui/PasswordInput";
import { Button } from "@/shared/ui/Button";
import { Input } from "@/shared/ui/Input";
import { ErrorState } from "@/shared/ui/ErrorState";
import { ApiError } from "@/shared/api/types";

export function SignupForm() {
  const router = useRouter();
  const { setSession } = useAuth();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setIsPending(true);
    setError(null);
    try {
      const user = await authApi.register({
        username: username.trim(),
        email: email.trim(),
        password,
      });
      setSession(user);
      router.push("/projects");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Signup failed");
    } finally {
      setIsPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto flex w-full max-w-sm flex-col gap-3">
      <Input
        placeholder="Username"
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        required
      />
      <Input
        type="email"
        placeholder="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
      />
      <PasswordInput
        placeholder="Password (min 8)"
        autoComplete="new-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        required
        minLength={8}
      />
      {error ? <ErrorState title="Could not sign up" description={error} /> : null}
      <Button type="submit" disabled={isPending}>
        {isPending ? "Creating account…" : "Create account"}
      </Button>
      <div className="relative my-1 text-center text-xs text-muted">
        <span className="bg-bg px-2">or</span>
      </div>
      <GitHubAuthButton next="/projects" label="Continue with GitHub" />
    </form>
  );
}
