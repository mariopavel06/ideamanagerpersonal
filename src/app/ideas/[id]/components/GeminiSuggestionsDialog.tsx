"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Check, Plus, X } from "lucide-react";

import type { IdeaNote } from "../types";
import CategoryIcon from "./CategoryIcon";
import styles from "./GeminiSuggestionsDialog.module.css";

export interface GeminiSuggestion {
  id: string;
  title: string;
  summary: string;
  categoryId: string;
  categoryName: string;
}

interface GeminiSuggestionsDialogProps {
  isOpen: boolean;
  reply: string | null;
  suggestions: GeminiSuggestion[];
  onClose: () => void;
  onAddSuggestion: (
    categoryId: string,
    input: { id: string; title: string; content: string }
  ) => Promise<{ note: IdeaNote | null; error: string | null }>;
  onRemoveSuggestion: (
    categoryId: string,
    noteId: string
  ) => Promise<string | null>;
}

export default function GeminiSuggestionsDialog({
  isOpen,
  reply,
  suggestions,
  onClose,
  onAddSuggestion,
  onRemoveSuggestion,
}: GeminiSuggestionsDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pendingOpsRef = useRef<Record<string, Promise<void>>>({});
  const [addedNoteIds, setAddedNoteIds] = useState<Record<string, string>>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  const enqueueOp = (suggestionId: string, task: () => Promise<void>) => {
    const previous = pendingOpsRef.current[suggestionId] ?? Promise.resolve();
    const next = previous.catch(() => undefined).then(task);
    pendingOpsRef.current[suggestionId] = next;
  };

  const handleToggleSuggestion = (suggestion: GeminiSuggestion) => {
    setErrorMessage(null);

    const existingNoteId = addedNoteIds[suggestion.id];

    if (existingNoteId) {
      // Optimistically mark as removed immediately
      setAddedNoteIds((prev) => {
        const next = { ...prev };
        delete next[suggestion.id];
        return next;
      });

      enqueueOp(suggestion.id, async () => {
        const error = await onRemoveSuggestion(
          suggestion.categoryId,
          existingNoteId
        );
        if (error) {
          setErrorMessage(error);
          setAddedNoteIds((prev) => ({
            ...prev,
            [suggestion.id]: existingNoteId,
          }));
        }
      });
    } else {
      // Generate UUID client-side so UI flips to Added instantaneously
      const clientNoteId = crypto.randomUUID();
      setAddedNoteIds((prev) => ({
        ...prev,
        [suggestion.id]: clientNoteId,
      }));

      enqueueOp(suggestion.id, async () => {
        const { error } = await onAddSuggestion(suggestion.categoryId, {
          id: clientNoteId,
          title: suggestion.title,
          content: suggestion.summary,
        });
        if (error) {
          setErrorMessage(error);
          setAddedNoteIds((prev) => {
            if (prev[suggestion.id] !== clientNoteId) return prev;
            const next = { ...prev };
            delete next[suggestion.id];
            return next;
          });
        }
      });
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={styles.content}>
        <div className={styles.header}>
          <div className={styles.titleGroup}>
            <Image
              src="/gemini-icon.png"
              alt="Gemini"
              width={22}
              height={22}
              className={styles.geminiIcon}
            />
            <h2 className={styles.title}>Gemini Suggestions</h2>
          </div>
          <button
            type="button"
            aria-label="Close suggestions"
            className={styles.closeButton}
            onClick={onClose}
          >
            <X size={18} strokeWidth={2} />
          </button>
        </div>

        {reply && <p className={styles.replyText}>{reply}</p>}

        {errorMessage && (
          <p className={styles.errorMessage} role="alert">
            {errorMessage}
          </p>
        )}

        <div className={styles.suggestionsList}>
          {suggestions.map((suggestion) => {
            const isAdded = Boolean(addedNoteIds[suggestion.id]);

            return (
              <article key={suggestion.id} className={styles.suggestionCard}>
                <div className={styles.suggestionTop}>
                  <span className={styles.categoryPill}>
                    <CategoryIcon name={suggestion.categoryName} size={13} />
                    <span>{suggestion.categoryName}</span>
                  </span>

                  <button
                    type="button"
                    className={`${styles.toggleButton} ${
                      isAdded ? styles.toggleButtonAdded : ""
                    }`}
                    aria-pressed={isAdded}
                    title={isAdded ? "Click to remove" : "Add to category"}
                    onClick={() => handleToggleSuggestion(suggestion)}
                  >
                    {isAdded ? (
                      <>
                        <Check size={14} strokeWidth={2.5} />
                        <span>Added</span>
                      </>
                    ) : (
                      <>
                        <Plus size={14} strokeWidth={2.5} />
                        <span>Add</span>
                      </>
                    )}
                  </button>
                </div>

                <h3 className={styles.suggestionTitle}>{suggestion.title}</h3>
                <p className={styles.suggestionSummary}>{suggestion.summary}</p>
              </article>
            );
          })}
        </div>

        <div className={styles.footer}>
          <button
            type="button"
            className={styles.doneButton}
            onClick={onClose}
          >
            Done
          </button>
        </div>
      </div>
    </dialog>
  );
}
