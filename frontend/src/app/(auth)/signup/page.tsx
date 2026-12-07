import Link from "next/link";
import { SignupForm } from "@/features/auth";

export default function SignupPage() {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-fg">Create account</h1>
        <p className="mt-1 text-sm text-muted">Save code to the cloud and come back to it.</p>
      </div>
      <SignupForm />
      <p className="text-center text-sm text-muted">
        Already have an account?{" "}
        <Link href="/login" className="text-accent hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
