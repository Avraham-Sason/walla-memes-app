import styles from "./EditMemeModal.module.css";
import type {
  EditMemeModalActionsProps,
  EditMemeModalFormProps,
  EditMemeNameFieldProps,
} from "./types";

const EDIT_MEME_NAME_ID = "edit-meme-name";
const EDIT_MEME_ERROR_ID = "edit-meme-error";

export function EditMemeModalActions({
  labels,
  saving,
  saveDisabled,
  onCancel,
}: EditMemeModalActionsProps) {
  return (
    <div className={styles.actions}>
      <button
        className={`${styles.button} ${styles.cancel}`}
        type="button"
        disabled={saving}
        onClick={onCancel}
      >
        {labels.cancel}
      </button>
      <button
        className={`${styles.button} ${styles.save}`}
        type="submit"
        disabled={saveDisabled}
        aria-busy={saving}
      >
        {saving ? labels.saving : labels.save}
      </button>
    </div>
  );
}

export function EditMemeModalForm({
  labels,
  name,
  saving,
  saveDisabled,
  errorMessage,
  modalRef,
  inputRef,
  onNameChange,
  onCancel,
  onSubmit,
}: EditMemeModalFormProps) {
  const hasError = errorMessage.length > 0;

  return (
    <form
      className={styles.modal}
      ref={modalRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-meme-title"
      aria-describedby={hasError ? EDIT_MEME_ERROR_ID : undefined}
      onClick={(event) => event.stopPropagation()}
      onSubmit={onSubmit}
    >
      <button
        className={styles.closeButton}
        type="button"
        aria-label={labels.closeDialog}
        disabled={saving}
        onClick={onCancel}
      >
        <span aria-hidden="true">&times;</span>
      </button>
      <h2 className={styles.title} id="edit-meme-title">
        {labels.title}
      </h2>
      <EditMemeNameField
        labels={labels}
        name={name}
        saving={saving}
        errorMessage={errorMessage}
        inputRef={inputRef}
        onNameChange={onNameChange}
      />
      <p
        className={styles.error}
        id={EDIT_MEME_ERROR_ID}
        role={hasError ? "alert" : undefined}
      >
        {errorMessage}
      </p>
      <EditMemeModalActions
        labels={labels}
        saving={saving}
        saveDisabled={saveDisabled}
        onCancel={onCancel}
      />
    </form>
  );
}

export function EditMemeNameField({
  labels,
  name,
  saving,
  errorMessage,
  inputRef,
  onNameChange,
}: EditMemeNameFieldProps) {
  const hasError = errorMessage.length > 0;

  return (
    <label className={styles.field} htmlFor={EDIT_MEME_NAME_ID}>
      <span className={styles.label}>{labels.nameLabel}</span>
      <input
        className={styles.input}
        id={EDIT_MEME_NAME_ID}
        ref={inputRef}
        value={name}
        maxLength={200}
        disabled={saving}
        aria-invalid={hasError}
        aria-errormessage={hasError ? EDIT_MEME_ERROR_ID : undefined}
        dir="auto"
        onChange={(event) => onNameChange(event.target.value)}
      />
    </label>
  );
}
