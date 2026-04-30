"use client";

import { LanguageProvider } from "@/components/i18n";
import type { Language } from "@/lib/i18n";
import type { Meme, PageResponse } from "@/lib/types";
import {
  ActiveMemeEditor,
  EmptySearchState,
  InitialMemeListState,
  MemeGrid,
  MemeListFooter,
  MemeListHeader,
} from "./components";
import { useMemeList } from "./hooks";
import styles from "./MemeList.module.css";

type MemeListClientProps = {
  initialLanguage: Language;
  initialPage: PageResponse<Meme> | null;
  initialErrorMessage: string | null;
};

type InteractiveMemeListProps = Omit<MemeListClientProps, "initialLanguage">;

export function MemeListClient({
  initialLanguage,
  ...props
}: MemeListClientProps) {
  return (
    <LanguageProvider initialLanguage={initialLanguage}>
      <InteractiveMemeList {...props} />
    </LanguageProvider>
  );
}

function InteractiveMemeList({
  initialPage,
  initialErrorMessage,
}: InteractiveMemeListProps) {
  const {
    activeEditorProps,
    emptySearchProps,
    footerProps,
    gridProps,
    headerProps,
    initialStateProps,
  } = useMemeList({ initialPage, initialErrorMessage });

  return (
    <div className={styles.page}>
      <MemeListHeader {...headerProps} />
      <InitialMemeListState {...initialStateProps} />
      <MemeGrid {...gridProps} />
      <EmptySearchState {...emptySearchProps} />
      <MemeListFooter {...footerProps} />
      <ActiveMemeEditor {...activeEditorProps} />
    </div>
  );
}
