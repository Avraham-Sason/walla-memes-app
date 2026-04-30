import { cookies } from "next/headers";
import { getLocalizedErrorMessage } from "@/lib/errorMessages";
import { fetchMemesFromInternalApi, MEMES_PAGE_LIMIT } from "@/lib/api";
import {
  getLanguagePreference,
  languagePreferenceKey,
  translations,
} from "@/lib/i18n";
import type { Meme, PageResponse } from "@/lib/types";
import { MemeListClient } from "./clientComponents";

export async function MemeList() {
  const cookieStore = await cookies();
  const initialLanguage = getLanguagePreference(
    cookieStore.get(languagePreferenceKey)?.value,
  );
  let initialPage: PageResponse<Meme> | null = null;
  let initialErrorMessage: string | null = null;

  try {
    initialPage = await fetchMemesFromInternalApi({ limit: MEMES_PAGE_LIMIT });
  } catch (error) {
    initialErrorMessage = getLocalizedErrorMessage(
      error,
      translations[initialLanguage],
    );
  }

  return (
    <MemeListClient
      initialLanguage={initialLanguage}
      initialPage={initialPage}
      initialErrorMessage={initialErrorMessage}
    />
  );
}
