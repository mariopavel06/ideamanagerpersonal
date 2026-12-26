"use client";

import { useState } from "react";

import { supabase } from "../../../lib/supabase";
import type { IdeaCategory, IdeaDetail, IdeaNote } from "./types";
import IdeaHero from "./components/IdeaHero";
import CategoryCounterGrid from "./components/CategoryCounterGrid";
import CategorySection from "./components/CategorySection";
import styles from "./page.module.css";

interface IdeaDetailClientProps {
  idea: IdeaDetail;
}

export default function IdeaDetailClient({ idea }: IdeaDetailClientProps) {
  const [categories, setCategories] = useState<IdeaCategory[]>(
    idea.idea_categories
  );
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(
    null
  );

  const handleSelectCategory = (categoryId: string) => {
    setSelectedCategoryId((prev) => (prev === categoryId ? null : categoryId));
  };

  const handleAddNote = async (
    categoryId: string,
    content: string
  ): Promise<string | null> => {
    const targetCategory = categories.find((cat) => cat.id === categoryId);
    const nextPosition =
      targetCategory && targetCategory.idea_notes.length > 0
        ? Math.max(...targetCategory.idea_notes.map((note) => note.position)) +
          1
        : 0;

    const { data, error } = await supabase
      .from("idea_notes")
      .insert({
        category_id: categoryId,
        content,
        position: nextPosition,
      })
      .select("*")
      .single();

    if (error || !data) {
      console.error("Error adding note:", error?.message);
      return error?.message ?? "Failed to add idea.";
    }

    const createdNote = data as IdeaNote;

    setCategories((prev) =>
      prev.map((category) =>
        category.id === categoryId
          ? {
              ...category,
              idea_notes: [...category.idea_notes, createdNote],
            }
          : category
      )
    );

    return null;
  };

  const handleDeleteNote = async (categoryId: string, noteId: string) => {
    const previousCategories = categories;

    setCategories((prev) =>
      prev.map((category) =>
        category.id === categoryId
          ? {
              ...category,
              idea_notes: category.idea_notes.filter(
                (note) => note.id !== noteId
              ),
            }
          : category
      )
    );

    const { error } = await supabase
      .from("idea_notes")
      .delete()
      .eq("id", noteId);

    if (error) {
      console.error("Error deleting note:", error.message);
      setCategories(previousCategories);
    }
  };

  const handleToggleNoteDone = async (noteId: string, nextDone: boolean) => {
    setCategories((prev) =>
      prev.map((category) => ({
        ...category,
        idea_notes: category.idea_notes.map((note) =>
          note.id === noteId ? { ...note, is_done: nextDone } : note
        ),
      }))
    );

    const { error } = await supabase
      .from("idea_notes")
      .update({ is_done: nextDone })
      .eq("id", noteId);

    if (error) {
      console.error("Error updating note status:", error.message);
      setCategories((prev) =>
        prev.map((category) => ({
          ...category,
          idea_notes: category.idea_notes.map((note) =>
            note.id === noteId ? { ...note, is_done: !nextDone } : note
          ),
        }))
      );
    }
  };

  const visibleCategories = selectedCategoryId
    ? categories.filter((category) => category.id === selectedCategoryId)
    : categories;

  return (
    <>
      <IdeaHero
        title={idea.title}
        summary={idea.summary}
        status={idea.status}
      />

      <CategoryCounterGrid
        categories={categories}
        selectedCategoryId={selectedCategoryId}
        onSelectCategory={handleSelectCategory}
      />

      {visibleCategories.length === 0 ? (
        <div className={styles.stateCard}>
          <p className={styles.stateMessage}>
            No categories yet for this idea.
          </p>
        </div>
      ) : (
        <div className={styles.categoriesStack}>
          {visibleCategories.map((category) => (
            <CategorySection
              key={category.id}
              category={category}
              onToggleNoteDone={handleToggleNoteDone}
              onAddNote={handleAddNote}
              onDeleteNote={handleDeleteNote}
            />
          ))}
        </div>
      )}
    </>
  );
}
