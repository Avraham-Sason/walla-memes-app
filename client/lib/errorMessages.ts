import { ApiError } from "./api";
import type { TranslationDictionary } from "./i18n";

export const getLocalizedErrorMessage = (
  error: unknown,
  dictionary: TranslationDictionary,
): string => {
  if (error instanceof ApiError) {
    if (error.reason === "request-failed" && error.status) {
      return dictionary.common.requestFailed(error.status);
    }

    if (error.reason === "unexpected-memes-response") {
      return dictionary.common.unexpectedMemesResponse;
    }

    if (error.reason === "unexpected-update-response") {
      return dictionary.common.unexpectedUpdateResponse;
    }
  }

  return dictionary.common.fallbackError;
};
