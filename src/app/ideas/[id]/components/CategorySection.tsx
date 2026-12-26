"use client";

import { useState } from "react";
import { Plus } from "lucide-react";

import type { IdeaCategory } from "../types";
import CategoryIcon from "./CategoryIcon";
import CategoryNoteCard from "./CategoryNoteCard";
import CategoryNoteAdder from "./CategoryNoteAdder";
import styles from "./CategorySection.module.css";

interface CategorySectionProps {
  category: IdeaCategory;
  onToggleNoteDone: (noteId: string, nextDone: boolean) => void;
  onAddNote: (categoryId: string, content: string) => Promise<string | null>;
  onDeleteNote: (categoryId: string, noteId: string) => void;
}

export default function CategorySection({
  category,
  onToggleNoteDone,
  onAddNote,
  onDeleteNote,
}: CategorySectionProps) {
  const [isAdding, setIsAdding] = useState(false);

  return (
    <section className={styles.wrapper} aria-label={category.name}>
      <div className={styles.header}>
        <div className={styles.titleGroup}>
          <span className={styles.iconBox}>
            <CategoryIcon name={category.name} size={17} />
          </span>
          <h3 className={styles.title}>{category.name}</h3>
        </div>
        <span className={styles.countBadge}>{category.idea_notes.length}</span>
      </div>

      {category.idea_notes.length === 0 && !isAdding ? (
        <p className={styles.emptyState}>No ideas in this category yet.</p>
      ) : (
        category.idea_notes.length > 0 && (
          <div className={styles.notesList}>
            {category.idea_notes.map((note) => (
              <CategoryNoteCard
                key={note.id}
                note={note}
                onToggleDone={onToggleNoteDone}
                onDelete={(noteId) => onDeleteNote(category.id, noteId)}
              />
            ))}
          </div>
        )
      )}

      {isAdding ? (
        <CategoryNoteAdder
          categoryName={category.name}
          onAdd={(content) => onAddNote(category.id, content)}
          onCancel={() => setIsAdding(false)}
        />
      ) : (
        <button
          type="button"
          className={styles.addButton}
          onClick={() => setIsAdding(true)}
        >
          <Plus size={16} strokeWidth={2} />
          <span>Add idea</span>
        </button>
      )}
    </section>
  );
}
