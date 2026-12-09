"use client";

import Link from "next/link";
import { ArrowRight, FileCode, Plus } from "lucide-react";
import { useCurrentUser } from "@/features/auth";
import { useProjectList } from "@/features/projects";
import { AdBanner } from "@/shared/ui/AdBanner";
import { Button } from "@/shared/ui/Button";
import { EmptyState } from "@/shared/ui/EmptyState";
import { PageHeader } from "@/shared/ui/PageHeader";
import { Spinner } from "@/shared/ui/Spinner";

export function DashboardHome() {
  const { user } = useCurrentUser();
  const { projects, isLoading } = useProjectList();
  const latest = projects[0];

  return (
    <div className="space-y-6">
      <PageHeader
        title={user ? `Welcome back, ${user.username}` : "Dashboard"}
        description="Pick up where you left off or start something new."
        actions={
          <Link href="/compiler">
            <Button>
              <Plus className="h-4 w-4" />
              New scratch
            </Button>
          </Link>
        }
      />

      <AdBanner slot="dashboard" />

      {isLoading ? <Spinner /> : null}

      {!isLoading && latest ? (
        <Link
          href={`/compiler/${latest.id}`}
          className="group flex items-center gap-4 rounded-xl border border-line bg-surface p-5 transition-colors hover:border-accent/50"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-accent/15 text-accent">
            <FileCode className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium uppercase tracking-wider text-muted">
              Continue where you left off
            </p>
            <p className="mt-1 truncate text-lg font-semibold text-fg">{latest.name}</p>
            <p className="mt-0.5 text-sm text-muted">
              Last updated {new Date(latest.updated_at).toLocaleString()}
            </p>
          </div>
          <ArrowRight className="h-5 w-5 text-muted transition-transform group-hover:translate-x-1 group-hover:text-accent" />
        </Link>
      ) : null}

      {!isLoading && !latest ? (
        <EmptyState
          title="No saved projects yet"
          description="Open the compiler, write something, and click Save."
        />
      ) : null}

      {!isLoading && projects.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-line bg-surface p-5">
            <p className="text-xs uppercase tracking-wider text-muted">Projects</p>
            <p className="mt-1 text-2xl font-semibold text-fg">{projects.length}</p>
          </div>
          <Link
            href="/projects"
            className="flex items-center justify-between rounded-xl border border-line bg-surface p-5 text-sm text-muted transition-colors hover:border-muted/40 hover:text-fg"
          >
            View all projects
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : null}
    </div>
  );
}
