import type { Meme } from "@/lib/types";
import type { FormEvent, RefObject } from "react";

export type EditMemeModalLabels = {
  title: string;
  nameLabel: string;
  nameRequired: string;
  closeDialog: string;
  cancel: string;
  save: string;
  saving: string;
};

export type EditMemeModalProps = {
  meme: Meme;
  saving: boolean;
  error: string | null;
  labels: EditMemeModalLabels;
  onCancel: () => void;
  onSave: (name: string) => Promise<void>;
};

export type EditMemeModalActionsProps = {
  labels: Pick<EditMemeModalLabels, "cancel" | "save" | "saving">;
  saving: boolean;
  saveDisabled: boolean;
  onCancel: () => void;
};

export type EditMemeModalFormProps = {
  labels: EditMemeModalLabels;
  name: string;
  saving: boolean;
  saveDisabled: boolean;
  errorMessage: string;
  modalRef: RefObject<HTMLFormElement | null>;
  inputRef: RefObject<HTMLInputElement | null>;
  onNameChange: (name: string) => void;
  onCancel: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

export type EditMemeNameFieldProps = {
  labels: Pick<EditMemeModalLabels, "nameLabel">;
  name: string;
  saving: boolean;
  errorMessage: string;
  inputRef: RefObject<HTMLInputElement | null>;
  onNameChange: (name: string) => void;
};
