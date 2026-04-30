import Image from "next/image";
import type { MemeCardProps } from "./types";
import styles from "./MemeCard.module.css";
import { useMemeCard } from "./hooks";

const MEME_IMAGE_SIZES =
  "(max-width: 680px) 100vw, (max-width: 1080px) 50vw, 33vw";

export function MemeCard({ eagerImage, meme, labels, onEdit }: MemeCardProps) {
  const { imageFailed, onImageError, onEditClick } = useMemeCard({
    meme,
    onEdit,
  });

  return (
    <article className={styles.card}>
      <div className={styles.imageShell}>
        {imageFailed ? (
          <div className={styles.fallback}>{labels.imageUnavailable}</div>
        ) : (
          <Image
            className={styles.image}
            src={meme.url}
            alt={meme.name}
            fill
            priority={eagerImage}
            loading={eagerImage ? undefined : "lazy"}
            sizes={MEME_IMAGE_SIZES}
            onError={onImageError}
          />
        )}
      </div>
      <div className={styles.body}>
        <h2 className={styles.name}>{meme.name}</h2>
        <button className={styles.edit} type="button" onClick={onEditClick}>
          {labels.edit}
        </button>
      </div>
    </article>
  );
}
