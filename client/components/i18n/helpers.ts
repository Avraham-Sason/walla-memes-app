import { createContext } from "react";
import {
  defaultLanguage,
  getLanguagePreference,
  languagePreferenceKey,
  languagePreferenceMaxAgeSeconds,
  languages,
  type Language,
  type TranslationDictionary,
} from "@/lib/i18n";
import type { LanguageContextValue } from "./types";

const languageListeners = new Set<() => void>();
let storageListenerRegistered = false;

export const LanguageContext = createContext<LanguageContextValue | null>(null);

const notifyLanguageListeners = () => {
  languageListeners.forEach((listener) => listener());
};

const handleLanguageStorage = (event: StorageEvent) => {
  if (event.key === languagePreferenceKey) {
    notifyLanguageListeners();
  }
};

const ensureStorageListener = () => {
  if (storageListenerRegistered) {
    return;
  }

  window.addEventListener("storage", handleLanguageStorage);
  storageListenerRegistered = true;
};

const getCookieLanguage = (): Language => {
  const languageCookie = document.cookie
    .split("; ")
    .find((cookie) => cookie.startsWith(`${languagePreferenceKey}=`));

  if (!languageCookie) {
    return defaultLanguage;
  }

  try {
    return getLanguagePreference(
      decodeURIComponent(
        languageCookie.slice(languagePreferenceKey.length + 1),
      ),
    );
  } catch {
    return defaultLanguage;
  }
};

export const getStoredLanguage = (): Language => {
  if (typeof window === "undefined") {
    return defaultLanguage;
  }

  return getCookieLanguage();
};

export const subscribeToLanguage = (listener: () => void) => {
  languageListeners.add(listener);
  ensureStorageListener();

  return () => {
    languageListeners.delete(listener);

    if (languageListeners.size === 0 && storageListenerRegistered) {
      window.removeEventListener("storage", handleLanguageStorage);
      storageListenerRegistered = false;
    }
  };
};

export const setStoredLanguage = (language: Language) => {
  window.localStorage.setItem(languagePreferenceKey, language);
  document.cookie = `${languagePreferenceKey}=${encodeURIComponent(
    language,
  )}; Max-Age=${languagePreferenceMaxAgeSeconds}; Path=/; SameSite=Lax`;
  notifyLanguageListeners();
};

export const applyDocumentLanguage = (
  language: Language,
  dictionary: TranslationDictionary,
) => {
  const languageConfig = languages[language];

  document.documentElement.lang = languageConfig.htmlLang;
  document.documentElement.dir = languageConfig.direction;
  document.title = dictionary.metadata.title;
};
