import { createPortal } from "react-dom";
import { useTranslation } from "@/components/i18n";
import { languages } from "@/lib/i18n";
import type { EditMemeModalProps } from "./types";
import { EditMemeModalForm } from "./components";
import styles from "./EditMemeModal.module.css";
import { useEditMemeModal } from "./hooks";

export function EditMemeModal(props: EditMemeModalProps) {
  const { saving, error, labels } = props;
  const { language } = useTranslation();
  const direction = languages[language].direction;
  const {
    name,
    setName,
    handleCancel,
    handleSubmit,
    inputRef,
    modalRef,
    saveDisabled,
    validationError,
  } = useEditMemeModal(props);

  return createPortal(
    <div className={styles.overlay} dir={direction} onClick={handleCancel}>
      <EditMemeModalForm
        labels={labels}
        name={name}
        saving={saving}
        saveDisabled={saveDisabled}
        errorMessage={validationError ?? error ?? ""}
        modalRef={modalRef}
        inputRef={inputRef}
        onNameChange={setName}
        onCancel={handleCancel}
        onSubmit={handleSubmit}
      />
    </div>,
    document.body,
  );
}
