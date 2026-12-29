"use client";

import { SubmitEvent, useEffect, useRef, useState } from "react";
import { Plus } from "lucide-react";

import type { IdeaCategory } from "../types";
import CategoryIcon from "./CategoryIcon";
import styles from "./CategoryCounterGrid.module.css";

interface CategoryCounterGridProps {
  categories: IdeaCategory[];
  selectedCategoryId: string | null;
  onSelectCategory: (categoryId: string) => void;
  onAddCategory: (name: string) => Promise<string | null>;
}

export default function CategoryCounterGrid({
  categories,
  selectedCategoryId,
  onSelectCategory,
  onAddCategory,
}: CategoryCounterGridProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isAdding) {
      inputRef.current?.focus();
    }
  }, [isAdding]);

  const cancelAdding = () => {
    if (isSubmitting) return;
    setIsAdding(false);
    setNewCategoryName("");
    setErrorMessage(null);
  };

  const handleSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = newCategoryName.trim();
    if (!trimmed || isSubmitting) return;

    const duplicate = categories.some(
      (cat) => cat.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (duplicate) {
      setErrorMessage("A category with that name already exists.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    const error = await onAddCategory(trimmed);
    if (error) {
      setErrorMessage(error);
      setIsSubmitting(false);
      return;
    }

    setNewCategoryName("");
    setIsSubmitting(false);
    setIsAdding(false);
  };

  return (
    <section className={styles.container} aria-label="Idea categories summary">
      <div className={styles.grid}>
        {categories.map((category) => {
          const isSelected = selectedCategoryId === category.id;
          return (
            <button
              key={category.id}
              type="button"
              className={`${styles.counterCard} ${
                isSelected ? styles.counterCardSelected : ""
              }`}
              aria-pressed={isSelected}
              onClick={() => onSelectCategory(category.id)}
            >
              <div className={styles.leftGroup}>
                <span className={styles.iconBox}>
                  <CategoryIcon name={category.name} size={15} />
                </span>
                <span className={styles.name}>{category.name}</span>
              </div>
              <span className={styles.countBadge}>
                {category.idea_notes.length}
              </span>
            </button>
          );
        })}

        {!isAdding && (
          <button
            type="button"
            className={styles.addCategoryCard}
            onClick={() => {
              setErrorMessage(null);
              setIsAdding(true);
            }}
          >
            <Plus size={16} strokeWidth={2} />
            <span>Add category</span>
          </button>
        )}
      </div>

      {isAdding && (
        <form className={styles.addForm} onSubmit={handleSubmit}>
          <div className={styles.addFormRow}>
            <input
              ref={inputRef}
              type="text"
              className={styles.addInput}
              placeholder="New category name (e.g. Marketing)..."
              aria-label="New category name"
              value={newCategoryName}
              onChange={(e) => {
                setNewCategoryName(e.target.value);
                if (errorMessage) setErrorMessage(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  e.preventDefault();
                  cancelAdding();
                }
              }}
              disabled={isSubmitting}
              required
            />
            <button
              type="button"
              className={styles.cancelButton}
              onClick={cancelAdding}
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className={styles.submitButton}
              disabled={!newCategoryName.trim() || isSubmitting}
            >
              {isSubmitting ? "Adding..." : "Add"}
            </button>
          </div>
          {errorMessage && (
            <p className={styles.errorMessage} role="alert">
              {errorMessage}
            </p>
          )}
        </form>
      )}
    </section>
  );
}
