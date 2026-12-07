import { get } from "@/shared/api/http";
import type { Language } from "@/features/compiler/domain/types";

export const languageApi = {
  list(): Promise<Language[]> {
    return get<Language[]>("/api/v1/languages");
  },
};
