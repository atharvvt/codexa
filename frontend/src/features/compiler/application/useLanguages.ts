"use client";

import { useEffect, useState } from "react";
import { languageApi } from "@/features/compiler/data/languageApi";
import type { Language } from "@/features/compiler/domain/types";
import { ApiError } from "@/shared/api/types";

export function useLanguages() {
  const [languages, setLanguages] = useState<Language[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    languageApi
      .list()
      .then(setLanguages)
      .catch((err) => {
        setError(err instanceof ApiError ? err.message : "Failed to load languages");
      })
      .finally(() => setIsLoading(false));
  }, []);

  return { languages, error, isLoading };
}
