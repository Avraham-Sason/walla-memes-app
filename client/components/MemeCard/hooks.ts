import { useState } from "react";
import type { MemeCardProps, useMemeCardResult } from "./types";

export const useMemeCard = ({
  meme,
  onEdit,
}: Pick<MemeCardProps, "meme" | "onEdit">): useMemeCardResult => {
  const [imageFailed, setImageFailed] = useState(false);

  const handleImageError = () => {
    setImageFailed(true);
  };

  const handleEditClick = () => {
    onEdit(meme.url);
  };

  return {
    imageFailed,
    onImageError: handleImageError,
    onEditClick: handleEditClick,
  };
};
