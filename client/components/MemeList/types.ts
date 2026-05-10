import type { RefCallback } from "react";
import type {
  Language,
  TextDirection,
  TranslationDictionary,
} from "@/lib/i18n";
import type { Meme } from "@/lib/types";

export type LanguageOption = {
  language: Language;
  label: string;
  active: boolean;
};

export type MemeListHeaderProps = {
  searchValue: string;
  switchLabel: string;
  sectionLabel: string;
  title: string;
  countLabel: string;
  searchPlaceholder: string;
  direction: TextDirection;
  languageOptions: LanguageOption[];
  onSearchChange: (value: string) => void;
  onLanguageChange: (language: Language) => void;
};

export type InitialMemeListStateProps = {
  errorMessage: string | null;
  showSkeleton: boolean;
  retryLabel: string;
  onRetry: () => void;
};

export type ErrorMessageProps = {
  message: string;
  retryLabel: string;
  onRetry?: () => void;
};

export type LoadingSpinnerProps = {
  label: string;
};

export type MemeGridProps = {
  items: Meme[];
  labels: TranslationDictionary["memeCard"];
  onEdit: (url: string) => void;
};

export type EmptySearchStateProps = {
  show: boolean;
  message: string;
  showLoadMore: boolean;
  loadMoreLabel: string;
  loading: boolean;
  onLoadMore: () => void;
};

export type MemeListFooterProps = {
  loadedErrorMessage: string | null;
  showLoading: boolean;
  showEnd: boolean;
  showSentinel: boolean;
  showLoadMore: boolean;
  retryLabel: string;
  loadMoreLabel: string;
  loadingLabel: string;
  endLabel: string;
  onRetry: () => void;
  onLoadMore: () => void;
  sentinelRef: RefCallback<HTMLDivElement>;
};

export type ActiveMemeEditorProps = {
  meme: Meme | null;
  saving: boolean;
  error: string | null;
  labels: TranslationDictionary["editModal"];
  onCancel: () => void;
  onSave: (name: string) => Promise<void>;
};
