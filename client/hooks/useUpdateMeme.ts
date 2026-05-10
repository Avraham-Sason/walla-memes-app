import { useEffect, useRef, useState } from "react";
import { updateMemeName } from "@/lib/api";
import type { Meme } from "@/lib/types";

export const useUpdateMeme = () => {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<unknown | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const save = async (url: string, name: string): Promise<Meme> => {
    abortControllerRef.current?.abort();

    const controller = new AbortController();
    abortControllerRef.current = controller;
    setSaving(true);
    setError(null);

    try {
      return await updateMemeName(url, name, controller.signal);
    } catch (saveError) {
      if (abortControllerRef.current === controller) {
        setError(saveError);
      }

      throw saveError;
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
        setSaving(false);
      }
    }
  };

  useEffect(
    () => () => {
      abortControllerRef.current?.abort();
    },
    [],
  );

  return { save, saving, error };
};
