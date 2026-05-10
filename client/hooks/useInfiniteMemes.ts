import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { fetchMemes, MEMES_PAGE_LIMIT } from "@/lib/api";
import type { Meme, PageResponse } from "@/lib/types";

type UseInfiniteMemesOptions = {
  initialPage?: PageResponse<Meme> | null;
  initialErrorMessage?: string | null;
  limit?: number;
  searchQuery?: string;
};

const isAbortError = (error: unknown): boolean =>
  error instanceof DOMException && error.name === "AbortError";

const canLoadMoreFromPage = (page: PageResponse<Meme> | null): boolean =>
  page ? page.hasMore && page.nextCursor !== null : true;

const subscribeToBrowserFeatureSnapshot = () => () => {};

const getIntersectionObserverSupportSnapshot = (): boolean =>
  typeof IntersectionObserver !== "undefined";

const getServerIntersectionObserverSupportSnapshot = (): boolean => false;

export const useInfiniteMemes = ({
  initialPage = null,
  initialErrorMessage = null,
  limit = MEMES_PAGE_LIMIT,
  searchQuery = "",
}: UseInfiniteMemesOptions = {}) => {
  const initialHasMore = canLoadMoreFromPage(initialPage);
  const [items, setItems] = useState<Meme[]>(() => initialPage?.items ?? []);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<unknown | null>(initialErrorMessage);
  const supportsAutomaticLoading = useSyncExternalStore(
    subscribeToBrowserFeatureSnapshot,
    getIntersectionObserverSupportSnapshot,
    getServerIntersectionObserverSupportSnapshot,
  );

  const cursorRef = useRef<string | null>(initialPage?.nextCursor ?? null);
  const searchQueryRef = useRef(searchQuery);
  const hasMoreRef = useRef(initialHasMore);
  const inFlightRef = useRef(false);
  const mountedRef = useRef(false);
  const requestVersionRef = useRef(0);
  const shouldLoadInitialPageRef = useRef(!initialPage && !initialErrorMessage);
  const abortControllerRef = useRef<AbortController | null>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const loadMoreRef = useRef<() => Promise<void>>(async () => {});

  const loadMore = async () => {
    if (inFlightRef.current || !hasMoreRef.current) {
      return;
    }

    const controller = new AbortController();
    const requestVersion = requestVersionRef.current + 1;

    requestVersionRef.current = requestVersion;
    abortControllerRef.current = controller;
    inFlightRef.current = true;

    if (mountedRef.current) {
      setLoading(true);
      setError(null);
    }

    try {
      const response = await fetchMemes({
        cursor: cursorRef.current,
        limit,
        search: searchQueryRef.current,
        signal: controller.signal,
      });

      if (!mountedRef.current || requestVersion !== requestVersionRef.current) {
        return;
      }

      setItems((currentItems) => [...currentItems, ...response.items]);
      const canLoadMore = response.hasMore && response.nextCursor !== null;
      cursorRef.current = response.nextCursor;
      hasMoreRef.current = canLoadMore;
      setHasMore(canLoadMore);
    } catch (fetchError) {
      if (
        !mountedRef.current ||
        isAbortError(fetchError) ||
        requestVersion !== requestVersionRef.current
      ) {
        return;
      }

      setError(fetchError);
    } finally {
      if (
        abortControllerRef.current === controller &&
        requestVersion === requestVersionRef.current
      ) {
        abortControllerRef.current = null;
        inFlightRef.current = false;

        if (mountedRef.current) {
          setLoading(false);
        }
      }
    }
  };

  useEffect(() => {
    loadMoreRef.current = loadMore;
  });

  useEffect(() => {
    if (searchQueryRef.current === searchQuery) {
      return;
    }

    searchQueryRef.current = searchQuery;
    requestVersionRef.current += 1;
    abortControllerRef.current?.abort();
    cursorRef.current = null;
    hasMoreRef.current = true;
    inFlightRef.current = false;
    setItems([]);
    setHasMore(true);
    setError(null);
    setLoading(false);
    void loadMoreRef.current();
  }, [searchQuery]);

  const sentinelRef = (node: HTMLDivElement | null) => {
    observerRef.current?.disconnect();

    if (!node) {
      return;
    }

    if (typeof IntersectionObserver === "undefined") {
      return;
    }

    observerRef.current = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];

        if (entry?.isIntersecting) {
          void loadMoreRef.current();
        }
      },
      { rootMargin: "240px" },
    );
    observerRef.current.observe(node);
  };

  const replaceMeme = (updatedMeme: Meme) => {
    setItems((currentItems) =>
      currentItems.map((item) =>
        item.url === updatedMeme.url ? updatedMeme : item,
      ),
    );
  };

  useEffect(() => {
    mountedRef.current = true;

    if (shouldLoadInitialPageRef.current) {
      shouldLoadInitialPageRef.current = false;
      void loadMoreRef.current();
    }

    return () => {
      mountedRef.current = false;
      observerRef.current?.disconnect();
      abortControllerRef.current?.abort();
    };
  }, [limit]);

  return {
    items,
    hasMore,
    loading,
    error,
    retry: loadMore,
    sentinelRef,
    supportsAutomaticLoading,
    replaceMeme,
  };
};
