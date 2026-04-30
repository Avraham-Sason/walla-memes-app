import type { ReactNode } from "react";
import type { Language, TranslationDictionary } from "@/lib/i18n";

export type LanguageContextValue = {
  language: Language;
  setLanguage: (language: Language) => void;
  dictionary: TranslationDictionary;
};

export type LanguageProviderProps = {
  children: ReactNode;
  initialLanguage: Language;
};

export type LanguageProviderViewProps = LanguageProviderProps & {
  value: LanguageContextValue;
};
