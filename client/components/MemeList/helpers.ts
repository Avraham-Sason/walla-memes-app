import {
  languages,
  supportedLanguages,
  type Language,
  type TranslationDictionary,
} from "@/lib/i18n";
import type { Meme } from "@/lib/types";
import { getLocalizedErrorMessage } from "@/lib/errorMessages";
import type { LanguageOption } from "./types";

export const SKELETON_CARD_COUNT = 6;

export const getSearchQuery = (value: string) => value.trim().toLowerCase();

export const getActiveMeme = (items: Meme[], activeEditUrl: string | null) =>
  items.find((item) => item.url === activeEditUrl) ?? null;

export const getEmptySearchMessage = (
  hasMore: boolean,
  dictionary: TranslationDictionary["memeList"],
) => (hasMore ? dictionary.noLoadedSearchResults : dictionary.noSearchResults);

export const getCountLabel = ({
  searchActive,
  visibleCount,
  loadedCount,
  dictionary,
}: {
  searchActive: boolean;
  visibleCount: number;
  loadedCount: number;
  dictionary: TranslationDictionary["memeList"];
}) =>
  searchActive
    ? dictionary.shownCount(visibleCount, loadedCount)
    : dictionary.loadedCount(loadedCount);

export const getErrorMessage = (
  error: unknown | null,
  dictionary: TranslationDictionary,
) => {
  if (!error) {
    return null;
  }

  return typeof error === "string"
    ? error
    : getLocalizedErrorMessage(error, dictionary);
};

export const getLanguageOptions = (
  activeLanguage: Language,
): LanguageOption[] =>
  supportedLanguages.map((language) => ({
    language,
    label: languages[language].label,
    active: language === activeLanguage,
  }));
