import { Calendar, CheckCircle2, X } from "lucide-react";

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
  onDelete: (noteId: string) => void;
}

export default function CategoryNoteCard({
  note,
  onToggleDone,
  onDelete,
}: CategoryNoteCardProps) {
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

        <button
          type="button"
          className={styles.deleteButton}
          aria-label="Delete idea"
          onClick={() => onDelete(note.id)}
        >
          <X size={18} strokeWidth={2} />
        </button>
      </div>

      <p className={styles.content}>{note.content}</p>

      <div className={styles.footer}>
        <Calendar size={14} strokeWidth={2} />
        <span>{formatNoteDate(note.created_at)}</span>
      </div>
    </article>
  );
}
