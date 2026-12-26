"use client";

import { SubmitEvent, useEffect, useRef, useState } from "react";

import styles from "./CategoryNoteAdder.module.css";

function getCategoryPlaceholder(categoryName: string): string {
  const normalized = categoryName.trim().toLowerCase();

  if (normalized.includes("social")) {
    return "Add a Social idea (e.g. post, reel, campaign)...";
  }

  if (
    normalized.includes("financ") ||
    normalized.includes("money") ||
    normalized.includes("budget")
  ) {
    return "Add a Financial idea (e.g. pricing, revenue, budget)...";
  }

  if (normalized.includes("collab") || normalized.includes("team")) {
    return "Add a Collaboration idea (e.g. partner, creator, outreach)...";
  }

  if (normalized.includes("improv") || normalized.includes("future")) {
    return "Add a Future Improvement idea (e.g. feature, upgrade)...";
  }

  return `Add a ${categoryName} idea...`;
}

interface CategoryNoteAdderProps {
  categoryName: string;
  onAdd: (content: string) => Promise<string | null>;
  onCancel: () => void;
}

export default function CategoryNoteAdder({
  categoryName,
  onAdd,
  onCancel,
}: CategoryNoteAdderProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [content, setContent] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  const submitNote = async () => {
    const trimmed = content.trim();
    if (!trimmed || isSubmitting) return;

    setIsSubmitting(true);
    setErrorMessage(null);

    const error = await onAdd(trimmed);

    if (error) {
      setErrorMessage(error);
      setIsSubmitting(false);
      return;
    }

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
      <textarea
        ref={textareaRef}
        rows={3}
        className={styles.textarea}
        placeholder={getCategoryPlaceholder(categoryName)}
        aria-label={`New ${categoryName} idea`}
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
