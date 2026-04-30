import { useEffect, useRef, useState, type FormEvent } from "react";
import type { EditMemeModalProps } from "./types";
import { getFocusableElements } from "./helpers";

export const useEditMemeModal = ({
  meme,
  saving,
  labels,
  onCancel,
  onSave,
}: EditMemeModalProps) => {
  const [name, setName] = useState(meme.name);
  const modalRef = useRef<HTMLFormElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const trimmedName = name.trim();
  const saveDisabled = saving || trimmedName.length === 0;
  const validationError = trimmedName.length === 0 ? labels.nameRequired : null;

  useEffect(() => {
    const previousActiveElement = document.activeElement;
    inputRef.current?.focus();
    inputRef.current?.select();

    return () => {
      if (previousActiveElement instanceof HTMLElement) {
        previousActiveElement.focus();
      }
    };
  }, []);

  useEffect(() => {
    const scrollY = window.scrollY;
    const originalOverflow = document.body.style.overflow;
    const originalPosition = document.body.style.position;
    const originalTop = document.body.style.top;
    const originalWidth = document.body.style.width;

    document.body.style.overflow = "hidden";
    document.body.style.position = "fixed";
    document.body.style.top = `-${scrollY}px`;
    document.body.style.width = "100%";

    return () => {
      document.body.style.overflow = originalOverflow;
      document.body.style.position = originalPosition;
      document.body.style.top = originalTop;
      document.body.style.width = originalWidth;

      if (!window.navigator.userAgent.toLowerCase().includes("jsdom")) {
        window.scrollTo(0, scrollY);
      }
    };
  }, []);

  const handleCancel = () => {
    if (!saving) {
      onCancel();
    }
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (!saving) {
          onCancel();
        }
        return;
      }

      if (event.key !== "Tab" || !modalRef.current) {
        return;
      }

      const focusableElements = getFocusableElements(modalRef.current);
      const firstElement = focusableElements[0];
      const lastElement = focusableElements.at(-1);

      if (!firstElement || !lastElement) {
        event.preventDefault();
        return;
      }

      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault();
        firstElement.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onCancel, saving]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (trimmedName.length === 0) {
      return;
    }

    try {
      await onSave(trimmedName);
    } catch {
      inputRef.current?.focus();
    }
  };
  return {
    name,
    setName,
    modalRef,
    inputRef,
    saveDisabled,
    validationError,
    handleCancel,
    handleSubmit,
  };
};
