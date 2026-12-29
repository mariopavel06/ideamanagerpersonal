"use client";

import { SubmitEvent, useEffect, useRef, useState } from "react";
import { Calendar, CheckCircle2, Pencil, X } from "lucide-react";

import type { IdeaNote } from "../types";
import styles from "./CategoryNoteCard.module.css";

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

function formatNoteDate(dateString: string): string {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "";
  return dateFormatter.format(date);
}

interface CategoryNoteCardProps {
  note: IdeaNote;
  onToggleDone: (noteId: string, nextDone: boolean) => void;
  onEdit: (
    noteId: string,
    updates: { title: string | null; content: string }
  ) => Promise<string | null>;
  onDelete: (noteId: string) => void;
}

export default function CategoryNoteCard({
  note,
  onToggleDone,
  onEdit,
  onDelete,
}: CategoryNoteCardProps) {
  const titleInputRef = useRef<HTMLInputElement>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState(note.title ?? "");
  const [draftContent, setDraftContent] = useState(note.content);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isEditing) {
      titleInputRef.current?.focus();
    }
  }, [isEditing]);

  const startEditing = () => {
    setDraftTitle(note.title ?? "");
    setDraftContent(note.content);
    setErrorMessage(null);
    setIsEditing(true);
  };

  const cancelEditing = () => {
    if (isSaving) return;
    setIsEditing(false);
    setErrorMessage(null);
  };

  const saveChanges = async () => {
    const trimmedContent = draftContent.trim();
    if (!trimmedContent || isSaving) return;

    setIsSaving(true);
    setErrorMessage(null);

    const error = await onEdit(note.id, {
      title: draftTitle.trim() || null,
      content: trimmedContent,
    });

    if (error) {
      setErrorMessage(error);
      setIsSaving(false);
      return;
    }

    setIsSaving(false);
    setIsEditing(false);
  };

  const handleSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    await saveChanges();
  };

  return (
    <article className={styles.card}>
      <div className={styles.topRow}>
        <button
          type="button"
          className={styles.tickButton}
          aria-pressed={note.is_done}
          aria-label={
            note.is_done
              ? "Mark idea as not implemented"
              : "Mark idea as implemented"
          }
          onClick={() => onToggleDone(note.id, !note.is_done)}
        >
          <CheckCircle2
            size={20}
            strokeWidth={2}
            className={note.is_done ? styles.tickDone : styles.tickPending}
          />
        </button>

        <div className={styles.topActions}>
          {!isEditing && (
            <button
              type="button"
              className={styles.actionButton}
              aria-label="Edit idea"
              title="Edit title & summary"
              onClick={startEditing}
            >
              <Pencil size={16} strokeWidth={2} />
            </button>
          )}
          <button
            type="button"
            className={styles.actionButton}
            aria-label="Delete idea"
            title="Delete idea"
            onClick={() => onDelete(note.id)}
          >
            <X size={18} strokeWidth={2} />
          </button>
        </div>
      </div>

      {isEditing ? (
        <form className={styles.editForm} onSubmit={handleSubmit}>
          <input
            ref={titleInputRef}
            type="text"
            className={styles.titleInput}
            placeholder="Title (optional)"
            aria-label="Sub-idea title"
            value={draftTitle}
            onChange={(e) => setDraftTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.preventDefault();
                cancelEditing();
              }
            }}
            disabled={isSaving}
          />
          <textarea
            rows={3}
            className={styles.contentTextarea}
            placeholder="Summary..."
            aria-label="Sub-idea summary"
            value={draftContent}
            onChange={(e) => setDraftContent(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.preventDefault();
                cancelEditing();
              } else if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                void saveChanges();
              }
            }}
            disabled={isSaving}
            required
          />
          {errorMessage && (
            <p className={styles.errorMessage} role="alert">
              {errorMessage}
            </p>
          )}
          <div className={styles.editActions}>
            <button
              type="button"
              className={styles.cancelButton}
              onClick={cancelEditing}
              disabled={isSaving}
            >
              Cancel
            </button>
            <button
              type="submit"
              className={styles.saveButton}
              disabled={!draftContent.trim() || isSaving}
            >
              {isSaving ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      ) : (
        <div className={styles.body}>
          {note.title && <h4 className={styles.title}>{note.title}</h4>}
          <p
            className={
              note.title ? styles.contentWithTitle : styles.content
            }
          >
            {note.content}
          </p>
        </div>
      )}

      <div className={styles.footer}>
        <Calendar size={14} strokeWidth={2} />
        <span>{formatNoteDate(note.created_at)}</span>
      </div>
    </article>
  );
}
