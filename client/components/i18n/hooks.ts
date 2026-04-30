import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
} from "react";
import type { Language } from "@/lib/i18n";
import { translations } from "@/lib/i18n";
import {
  applyDocumentLanguage,
  getStoredLanguage,
  LanguageContext,
  setStoredLanguage,
  subscribeToLanguage,
} from "./helpers";

export const useLanguageProviderValue = (initialLanguage: Language) => {
  const language = useSyncExternalStore(
    subscribeToLanguage,
    getStoredLanguage,
    () => initialLanguage,
  );

  const setLanguage = useCallback((nextLanguage: typeof language) => {
    setStoredLanguage(nextLanguage);
  }, []);

  const dictionary = translations[language];

  useEffect(() => {
    applyDocumentLanguage(language, dictionary);
  }, [dictionary, language]);

  return useMemo(
    () => ({
      language,
      setLanguage,
      dictionary,
    }),
    [dictionary, language, setLanguage],
  );
};

export const useTranslationValue = () => {
  const context = useContext(LanguageContext);

  if (!context) {
    throw new Error("useTranslation must be used inside LanguageProvider.");
  }

  return context;
};
