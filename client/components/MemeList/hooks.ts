import { useMemo, useState } from "react";
import { useTranslation } from "@/components/i18n";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useInfiniteMemes } from "@/hooks/useInfiniteMemes";
import { useUpdateMeme } from "@/hooks/useUpdateMeme";
import { languages } from "@/lib/i18n";
import type { Meme, PageResponse } from "@/lib/types";
import {
  getActiveMeme,
  getCountLabel,
  getEmptySearchMessage,
  getErrorMessage,
  getLanguageOptions,
  getSearchQuery,
} from "./helpers";

type UseMemeListOptions = {
  initialPage: PageResponse<Meme> | null;
  initialErrorMessage: string | null;
};

export const useMemeList = ({
  initialPage,
  initialErrorMessage,
}: UseMemeListOptions) => {
  const { dictionary, language, setLanguage } = useTranslation();
  const { common, editModal, memeCard, memeList } = dictionary;
  const [searchValue, setSearchValue] = useState("");
  const debouncedSearchValue = useDebouncedValue(searchValue, 250);
  const searchQuery = getSearchQuery(debouncedSearchValue);
  const searchActive = searchQuery.length > 0;
  const {
    items,
    hasMore,
    loading,
    error,
    retry,
    sentinelRef,
    supportsAutomaticLoading,
    replaceMeme,
  } = useInfiniteMemes({ initialPage, initialErrorMessage, searchQuery });
  const { save, saving, error: updateError } = useUpdateMeme();
  const [activeEditUrl, setActiveEditUrl] = useState<string | null>(null);
  const hasItems = items.length > 0;

  const activeMeme = useMemo(
    () => getActiveMeme(items, activeEditUrl),
    [activeEditUrl, items],
  );

  const errorMessage = getErrorMessage(error, dictionary);
  const updateErrorMessage = getErrorMessage(updateError, dictionary);
  const searchHasNoResults = searchActive && !loading && !error && !hasItems;
  const listHasNoResults =
    !searchActive && !loading && !error && !hasItems && !hasMore;

  const handleEdit = (url: string) => {
    setActiveEditUrl(url);
  };

  const handleCancelEdit = () => {
    setActiveEditUrl(null);
  };

  const handleSave = async (name: string) => {
    if (!activeMeme) {
      return;
    }

    const updatedMeme = await save(activeMeme.url, name);
    replaceMeme(updatedMeme);
    setActiveEditUrl(null);
  };

  return {
    headerProps: {
      searchValue,
      switchLabel: dictionary.language.switchLabel,
      sectionLabel: dictionary.siteChrome.sectionLabel,
      title: memeList.title,
      countLabel: getCountLabel({
        searchActive,
        visibleCount: items.length,
        loadedCount: items.length,
        dictionary: memeList,
      }),
      searchPlaceholder: memeList.searchPlaceholder,
      direction: languages[language].direction,
      languageOptions: getLanguageOptions(language),
      onSearchChange: setSearchValue,
      onLanguageChange: setLanguage,
    },
    initialStateProps: {
      errorMessage: hasItems ? null : errorMessage,
      showSkeleton: !hasItems && loading && !errorMessage,
      retryLabel: common.retry,
      onRetry: retry,
    },
    gridProps: {
      items,
      labels: memeCard,
      onEdit: handleEdit,
    },
    emptySearchProps: {
      show: searchHasNoResults || listHasNoResults,
      message: searchHasNoResults
        ? getEmptySearchMessage(hasMore, memeList)
        : memeList.emptyList,
      showLoadMore: hasMore && !supportsAutomaticLoading,
      loadMoreLabel: memeList.loadMore,
      loading,
      onLoadMore: retry,
    },
    footerProps: {
      loadedErrorMessage: hasItems ? errorMessage : null,
      showLoading: loading,
      showEnd: !loading && !hasMore && hasItems,
      showSentinel: hasMore && !errorMessage && supportsAutomaticLoading,
      showLoadMore: hasMore && !errorMessage && !supportsAutomaticLoading,
      retryLabel: common.retry,
      loadMoreLabel: memeList.loadMore,
      loadingLabel: memeList.loadingMemes,
      endLabel: memeList.endOfList,
      onRetry: retry,
      onLoadMore: retry,
      sentinelRef,
    },
    activeEditorProps: {
      meme: activeMeme,
      saving,
      error: updateErrorMessage,
      labels: editModal,
      onCancel: handleCancelEdit,
      onSave: handleSave,
    },
  };
};
