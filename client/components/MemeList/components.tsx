import { EditMemeModal } from "@/components/EditMemeModal";
import { MemeCard } from "@/components/MemeCard";
import { SKELETON_CARD_COUNT } from "./helpers";
import type {
  ActiveMemeEditorProps,
  EmptySearchStateProps,
  ErrorMessageProps,
  InitialMemeListStateProps,
  LoadingSpinnerProps,
  MemeGridProps,
  MemeListFooterProps,
  MemeListHeaderProps,
} from "./types";
import styles from "./MemeList.module.css";

export function MemeListHeader({
  searchValue,
  switchLabel,
  sectionLabel,
  title,
  countLabel,
  searchPlaceholder,
  direction,
  languageOptions,
  onSearchChange,
  onLanguageChange,
}: MemeListHeaderProps) {
  return (
    <header className={styles.siteHeader} dir={direction}>
      <div className={styles.headerBottom}>
        <div className={styles.titleGroup}>
          <span className={styles.sectionLabel}>{sectionLabel}</span>
          <h2 className={styles.title}>{title}</h2>
        </div>

        <label className={styles.search}>
          <input
            className={`${styles.textInput} ${styles.searchInput}`}
            type="search"
            value={searchValue}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            dir={direction}
            onChange={(event) => onSearchChange(event.target.value)}
          />
        </label>
        <p className={styles.count}>{countLabel}</p>
        <div className={styles.languageSwitch} aria-label={switchLabel}>
          {languageOptions.map((option) => (
            <button
              className={`${styles.languageButton} ${
                option.active ? styles.languageButtonActive : ""
              }`}
              key={option.language}
              type="button"
              aria-pressed={option.active}
              onClick={() => onLanguageChange(option.language)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>
    </header>
  );
}

export function InitialMemeListState({
  errorMessage,
  showSkeleton,
  retryLabel,
  onRetry,
}: InitialMemeListStateProps) {
  if (errorMessage) {
    return (
      <ErrorMessage
        message={errorMessage}
        retryLabel={retryLabel}
        onRetry={onRetry}
      />
    );
  }

  if (showSkeleton) {
    return <MemeSkeletonGrid />;
  }

  return null;
}

export function MemeGrid({ items, labels, onEdit }: MemeGridProps) {
  if (items.length === 0) {
    return null;
  }

  return (
    <div className={styles.grid}>
      {items.map((meme, index) => (
        <MemeCard
          key={meme.url}
          meme={meme}
          eagerImage={index === 0}
          onEdit={onEdit}
          labels={labels}
        />
      ))}
    </div>
  );
}

export function EmptySearchState({
  show,
  message,
  showLoadMore,
  loadMoreLabel,
  loading,
  onLoadMore,
}: EmptySearchStateProps) {
  if (!show) {
    return null;
  }

  return (
    <div className={`${styles.emptySearch} ${styles.fadeInUp}`}>
      <p className={styles.empty}>{message}</p>
      {showLoadMore ? (
        <button
          className={`${styles.button} ${styles.loadMore}`}
          type="button"
          onClick={onLoadMore}
          disabled={loading}
        >
          {loadMoreLabel}
        </button>
      ) : null}
    </div>
  );
}

export function MemeListFooter({
  loadedErrorMessage,
  showLoading,
  showEnd,
  showSentinel,
  showLoadMore,
  retryLabel,
  loadMoreLabel,
  loadingLabel,
  endLabel,
  onRetry,
  onLoadMore,
  sentinelRef,
}: MemeListFooterProps) {
  return (
    <>
      {loadedErrorMessage ? (
        <div className={`${styles.status} ${styles.fadeInUp}`}>
          <ErrorMessage
            message={loadedErrorMessage}
            retryLabel={retryLabel}
            onRetry={onRetry}
          />
        </div>
      ) : null}

      {showLoading ? (
        <div className={`${styles.status} ${styles.fadeInUp}`}>
          <LoadingSpinner label={loadingLabel} />
        </div>
      ) : null}

      {showEnd ? (
        <p className={`${styles.end} ${styles.fadeInUp}`}>{endLabel}</p>
      ) : null}

      {showLoadMore ? (
        <div className={`${styles.manualLoadMore} ${styles.fadeInUp}`}>
          <button
            className={`${styles.button} ${styles.loadMore}`}
            type="button"
            onClick={onLoadMore}
            disabled={showLoading}
          >
            {loadMoreLabel}
          </button>
        </div>
      ) : null}

      {showSentinel ? (
        <div ref={sentinelRef} className={styles.sentinel} />
      ) : null}
    </>
  );
}

export function ActiveMemeEditor({
  meme,
  saving,
  error,
  labels,
  onCancel,
  onSave,
}: ActiveMemeEditorProps) {
  if (!meme) {
    return null;
  }

  return (
    <EditMemeModal
      key={meme.url}
      meme={meme}
      saving={saving}
      error={error}
      labels={labels}
      onCancel={onCancel}
      onSave={onSave}
    />
  );
}

function ErrorMessage({ message, retryLabel, onRetry }: ErrorMessageProps) {
  return (
    <div className={styles.errorMessage} role="alert">
      <p className={styles.message}>{message}</p>
      {onRetry ? (
        <button
          className={`${styles.button} ${styles.retry}`}
          type="button"
          onClick={onRetry}
        >
          {retryLabel}
        </button>
      ) : null}
    </div>
  );
}

function LoadingSpinner({ label }: LoadingSpinnerProps) {
  return (
    <div className={styles.spinnerRow} role="status" aria-live="polite">
      <span className={styles.spinner} aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

function MemeSkeletonGrid() {
  return (
    <div className={`${styles.grid} ${styles.skeletonGrid}`} aria-hidden="true">
      {Array.from({ length: SKELETON_CARD_COUNT }, (_, index) => (
        <article
          className={`${styles.surfaceCard} ${styles.cardIn} ${styles.skeletonCard}`}
          key={index}
        >
          <div className={styles.skeletonImage} />
          <div className={styles.skeletonBody}>
            <span className={styles.skeletonLine} />
            <span
              className={`${styles.skeletonLine} ${styles.skeletonLineShort}`}
            />
          </div>
        </article>
      ))}
    </div>
  );
}
