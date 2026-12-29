"use client";

import { useState } from "react";
import { Plus, Trash2, X } from "lucide-react";

import type { IdeaCategory } from "../types";
import CategoryIcon from "./CategoryIcon";
import CategoryNoteCard from "./CategoryNoteCard";
import CategoryNoteAdder from "./CategoryNoteAdder";
import styles from "./CategorySection.module.css";

interface CategorySectionProps {
  category: IdeaCategory;
  onToggleNoteDone: (noteId: string, nextDone: boolean) => void;
  onAddNote: (
    categoryId: string,
    input: { title: string | null; content: string }
  ) => Promise<string | null>;
  onEditNote: (
    categoryId: string,
    noteId: string,
    updates: { title: string | null; content: string }
  ) => Promise<string | null>;
  onDeleteNote: (categoryId: string, noteId: string) => void;
  onDeleteCategory: (categoryId: string) => void;
}

export default function CategorySection({
  category,
  onToggleNoteDone,
  onAddNote,
  onEditNote,
  onDeleteNote,
  onDeleteCategory,
}: CategorySectionProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  return (
    <section className={styles.wrapper} aria-label={category.name}>
      <div className={styles.header}>
        <div className={styles.titleGroup}>
          <span className={styles.iconBox}>
            <CategoryIcon name={category.name} size={17} />
          </span>
          <h3 className={styles.title}>{category.name}</h3>
        </div>

        <div className={styles.headerActions}>
          {confirmingDelete ? (
            <>
              <button
                type="button"
                className={styles.confirmDeleteButton}
                onClick={() => onDeleteCategory(category.id)}
              >
                Delete
              </button>
              <button
                type="button"
                className={styles.iconActionButton}
                aria-label="Cancel delete category"
                onClick={() => setConfirmingDelete(false)}
              >
                <X size={16} strokeWidth={2} />
              </button>
            </>
          ) : (
            <>
              <span className={styles.countBadge}>
                {category.idea_notes.length}
              </span>
              <button
                type="button"
                className={styles.iconActionButton}
                aria-label={`Delete ${category.name} category`}
                title="Delete category"
                onClick={() => setConfirmingDelete(true)}
              >
                <Trash2 size={16} strokeWidth={2} />
              </button>
            </>
          )}
        </div>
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
                onEdit={(noteId, updates) =>
                  onEditNote(category.id, noteId, updates)
                }
                onDelete={(noteId) => onDeleteNote(category.id, noteId)}
              />
            ))}
          </div>
        )
      )}

      {isAdding ? (
        <CategoryNoteAdder
          categoryName={category.name}
          onAdd={(input) => onAddNote(category.id, input)}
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
