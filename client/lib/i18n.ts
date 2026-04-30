export const supportedLanguages = ["he", "en"] as const;

export type Language = (typeof supportedLanguages)[number];
export type TextDirection = "ltr" | "rtl";

export const defaultLanguage: Language = "he";
export const languagePreferenceKey = "memes-app-language";
export const languagePreferenceMaxAgeSeconds = 60 * 60 * 24 * 365;

export const languages = {
  he: {
    label: "עברית",
    htmlLang: "he",
    direction: "rtl",
  },
  en: {
    label: "English",
    htmlLang: "en",
    direction: "ltr",
  },
} as const satisfies Record<
  Language,
  {
    label: string;
    htmlLang: string;
    direction: TextDirection;
  }
>;

export const isLanguage = (value: unknown): value is Language =>
  typeof value === "string" && Object.hasOwn(languages, value);

export const getLanguagePreference = (value: unknown): Language =>
  isLanguage(value) ? value : defaultLanguage;

export const translations = {
  he: {
    metadata: {
      title: "אפליקציית ממים",
      description: "דפדוף ועריכה של ממים פופולריים.",
    },
    language: {
      switchLabel: "בחירת שפה",
    },
    siteChrome: {
      sectionLabel: "ואללה",
    },
    memeList: {
      title: "ממים",
      loadedCount: (count: number) => `${count} נטענו`,
      shownCount: (visibleCount: number, loadedCount: number) =>
        `${visibleCount} מתוך ${loadedCount} מוצגים`,
      searchPlaceholder: "חיפוש לפי שם",
      noLoadedSearchResults: "אין ממים טעונים שתואמים לחיפוש.",
      noSearchResults: "אין ממים שתואמים לחיפוש לאחר בדיקת כל הממים.",
      emptyList: "אין ממים להצגה.",
      loadMore: "טעינת עוד",
      loadingMemes: "טוען ממים",
      endOfList: "סוף הרשימה",
    },
    memeCard: {
      edit: "עריכה",
      imageUnavailable: "התמונה לא זמינה",
    },
    editModal: {
      title: "עריכת שם המם",
      nameLabel: "שם",
      nameRequired: "חובה להזין שם.",
      closeDialog: "סגירת חלון",
      cancel: "ביטול",
      save: "שמירה",
      saving: "שומר",
    },
    common: {
      retry: "ניסיון חוזר",
      fallbackError: "משהו השתבש.",
      requestFailed: (status: number) => `הבקשה נכשלה עם סטטוס ${status}.`,
      unexpectedMemesResponse: "התקבלה תגובת ממים לא צפויה.",
      unexpectedUpdateResponse: "התקבלה תגובת עדכון לא צפויה.",
    },
  },
  en: {
    metadata: {
      title: "Memes App",
      description: "Browse and edit popular memes.",
    },
    language: {
      switchLabel: "Language",
    },
    siteChrome: {
      sectionLabel: "Walla",
    },
    memeList: {
      title: "Memes",
      loadedCount: (count: number) => `${count} loaded`,
      shownCount: (visibleCount: number, loadedCount: number) =>
        `${visibleCount} of ${loadedCount} shown`,
      searchPlaceholder: "Search by name",
      noLoadedSearchResults: "No loaded memes match your search.",
      noSearchResults: "No memes match your search after checking all memes.",
      emptyList: "No memes available.",
      loadMore: "Load more",
      loadingMemes: "Loading memes",
      endOfList: "End of list",
    },
    memeCard: {
      edit: "Edit",
      imageUnavailable: "Image unavailable",
    },
    editModal: {
      title: "Edit meme name",
      nameLabel: "Name",
      nameRequired: "Name is required.",
      closeDialog: "Close dialog",
      cancel: "Cancel",
      save: "Save",
      saving: "Saving",
    },
    common: {
      retry: "Retry",
      fallbackError: "Something went wrong.",
      requestFailed: (status: number) =>
        `Request failed with status ${status}.`,
      unexpectedMemesResponse: "Unexpected memes response.",
      unexpectedUpdateResponse: "Unexpected update response.",
    },
  },
} as const;

export type TranslationDictionary = (typeof translations)[Language];
