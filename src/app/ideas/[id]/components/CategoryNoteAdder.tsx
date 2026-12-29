"use client";

import { SubmitEvent, useEffect, useRef, useState } from "react";

import styles from "./CategoryNoteAdder.module.css";

function getCategoryPlaceholder(categoryName: string): string {
  const normalized = categoryName.trim().toLowerCase();

  if (normalized.includes("social")) {
    return "Summary for this Social idea (e.g. post, reel, campaign)...";
  }

  if (
    normalized.includes("financ") ||
    normalized.includes("money") ||
    normalized.includes("budget")
  ) {
    return "Summary for this Financial idea (e.g. pricing, revenue, budget)...";
  }

  if (normalized.includes("collab") || normalized.includes("team")) {
    return "Summary for this Collaboration idea (e.g. partner, outreach)...";
  }

  if (normalized.includes("improv") || normalized.includes("future")) {
    return "Summary for this Future Improvement (e.g. feature, upgrade)...";
  }

  return `Summary for this ${categoryName} idea...`;
}

interface CategoryNoteAdderProps {
  categoryName: string;
  onAdd: (input: {
    title: string | null;
    content: string;
  }) => Promise<string | null>;
  onCancel: () => void;
}

export default function CategoryNoteAdder({
  categoryName,
  onAdd,
  onCancel,
}: CategoryNoteAdderProps) {
  const titleInputRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    titleInputRef.current?.focus();
  }, []);

  const submitNote = async () => {
    const trimmedContent = content.trim();
    if (!trimmedContent || isSubmitting) return;

    setIsSubmitting(true);
    setErrorMessage(null);

    const error = await onAdd({
      title: title.trim() || null,
      content: trimmedContent,
    });

    if (error) {
      setErrorMessage(error);
      setIsSubmitting(false);
      return;
    }

    setTitle("");
    setContent("");
    setIsSubmitting(false);
    onCancel();
  };

  const handleSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    await submitNote();
  };

  return (
    <form className={styles.composer} onSubmit={handleSubmit}>
      <input
        ref={titleInputRef}
        type="text"
        className={styles.titleInput}
        placeholder="Title (optional)"
        aria-label={`New ${categoryName} idea title`}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            if (!isSubmitting) onCancel();
          }
        }}
        disabled={isSubmitting}
      />

      <textarea
        rows={3}
        className={styles.textarea}
        placeholder={getCategoryPlaceholder(categoryName)}
        aria-label={`New ${categoryName} idea summary`}
        value={content}
        onChange={(e) => setContent(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            if (!isSubmitting) onCancel();
          } else if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            void submitNote();
          }
        }}
        disabled={isSubmitting}
        required
      />

      {errorMessage && (
        <p className={styles.errorMessage} role="alert">
          {errorMessage}
        </p>
      )}

      <div className={styles.actions}>
        <button
          type="button"
          className={styles.cancelButton}
          onClick={onCancel}
          disabled={isSubmitting}
        >
          Cancel
        </button>
        <button
          type="submit"
          className={styles.submitButton}
          disabled={!content.trim() || isSubmitting}
        >
          {isSubmitting ? "Adding..." : "Add"}
        </button>
      </div>
    </form>
  );
}
