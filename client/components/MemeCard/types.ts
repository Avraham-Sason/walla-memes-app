import type { Meme } from "@/lib/types";

export type MemeCardLabels = {
  edit: string;
  imageUnavailable: string;
};

export type MemeCardProps = {
  meme: Meme;
  onEdit: (url: string) => void;
  labels: MemeCardLabels;
  eagerImage?: boolean;
};

export type useMemeCardResult = {
  imageFailed: boolean;
  onImageError: () => void;
  onEditClick: () => void;
};
