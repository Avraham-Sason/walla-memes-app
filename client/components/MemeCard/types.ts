import type { Meme } from "@/lib/types";

export type MemeCardLabels = {
  edit: string;
  imageUnavailable: string;
};

export type MemeCardProps = {
  meme: Meme;
  onEdit: (id: string) => void;
  labels: MemeCardLabels;
  eagerImage?: boolean;
};

export type useMemeCardResult = {
  imageFailed: boolean;
  onImageError: () => void;
  onEditClick: () => void;
};
