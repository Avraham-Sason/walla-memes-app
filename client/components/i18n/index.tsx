import { LanguageContext } from "./helpers";
import { useLanguageProviderValue, useTranslationValue } from "./hooks";
import type { LanguageProviderProps } from "./types";

export function LanguageProvider({
  children,
  initialLanguage,
}: LanguageProviderProps) {
  const value = useLanguageProviderValue(initialLanguage);

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export const useTranslation = useTranslationValue;
