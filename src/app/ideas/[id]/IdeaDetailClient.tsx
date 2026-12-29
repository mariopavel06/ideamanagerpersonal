"use client";

import { useState } from "react";

import { supabase } from "../../../lib/supabase";
import { deleteIdeaIcon, uploadIdeaIcon } from "../../../lib/idea-icons";
import type { IdeaCategory, IdeaDetail, IdeaNote } from "./types";
import IdeaHero from "./components/IdeaHero";
import CategoryCounterGrid from "./components/CategoryCounterGrid";
import CategorySection from "./components/CategorySection";
import styles from "./page.module.css";

interface IdeaDetailClientProps {
  idea: IdeaDetail;
}

export default function IdeaDetailClient({ idea }: IdeaDetailClientProps) {
  const [ideaTitle, setIdeaTitle] = useState(idea.title);
  const [ideaSummary, setIdeaSummary] = useState<string | null>(idea.summary);
  const [iconPath, setIconPath] = useState<string | null>(idea.icon_path);
  const [categories, setCategories] = useState<IdeaCategory[]>(
    idea.idea_categories
  );
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(
    null
  );

  const handleSelectCategory = (categoryId: string) => {
    setSelectedCategoryId((prev) => (prev === categoryId ? null : categoryId));
  };

  const handleUpdateIdea = async (updates: {
    title: string;
    summary: string | null;
  }): Promise<string | null> => {
    const { data, error } = await supabase
      .from("ideas")
      .update({
        title: updates.title,
        summary: updates.summary,
      })
      .eq("id", idea.id)
      .select("title, summary")
      .single();

    if (error || !data) {
      console.error("Error updating idea:", error?.message);
      return error?.message ?? "Failed to update idea.";
    }

    setIdeaTitle(data.title);
    setIdeaSummary(data.summary);
    return null;
  };

  const handleUploadIcon = async (file: File): Promise<string | null> => {
    try {
      const nextPath = await uploadIdeaIcon(idea.id, file, iconPath);
      setIconPath(nextPath);
      return null;
    } catch (error) {
      return error instanceof Error ? error.message : "Failed to upload icon.";
    }
  };

  const handleDeleteIcon = async (): Promise<string | null> => {
    try {
      await deleteIdeaIcon(idea.id, iconPath);
      setIconPath(null);
      return null;
    } catch (error) {
      return error instanceof Error ? error.message : "Failed to remove icon.";
    }
  };

  const handleAddCategory = async (name: string): Promise<string | null> => {
    const nextPosition =
      categories.length > 0
        ? Math.max(...categories.map((cat) => cat.position)) + 1
        : 0;

    const { data, error } = await supabase
      .from("idea_categories")
      .insert({
        idea_id: idea.id,
        name,
        position: nextPosition,
      })
      .select("id, idea_id, name, position, created_at")
      .single();

    if (error || !data) {
      console.error("Error adding category:", error?.message);
      return error?.message ?? "Failed to add category.";
    }

    const newCategory: IdeaCategory = {
      ...data,
      idea_notes: [],
    };

    setCategories((prev) => [...prev, newCategory]);
    return null;
  };

  const handleDeleteCategory = async (categoryId: string) => {
    const previousCategories = categories;
    const previousSelected = selectedCategoryId;

    setCategories((prev) => prev.filter((cat) => cat.id !== categoryId));
    if (selectedCategoryId === categoryId) {
      setSelectedCategoryId(null);
    }

    const { error } = await supabase
      .from("idea_categories")
      .delete()
      .eq("id", categoryId);

    if (error) {
      console.error("Error deleting category:", error.message);
      setCategories(previousCategories);
      setSelectedCategoryId(previousSelected);
    }
  };

  const handleAddNote = async (
    categoryId: string,
    input: { title: string | null; content: string }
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
        title: input.title,
        content: input.content,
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

  const handleEditNote = async (
    categoryId: string,
    noteId: string,
    updates: { title: string | null; content: string }
  ): Promise<string | null> => {
    const { data, error } = await supabase
      .from("idea_notes")
      .update({
        title: updates.title,
        content: updates.content,
      })
      .eq("id", noteId)
      .select("*")
      .single();

    if (error || !data) {
      console.error("Error updating note:", error?.message);
      return error?.message ?? "Failed to update idea.";
    }

    const updatedNote = data as IdeaNote;

    setCategories((prev) =>
      prev.map((category) =>
        category.id === categoryId
          ? {
              ...category,
              idea_notes: category.idea_notes.map((note) =>
                note.id === noteId ? updatedNote : note
              ),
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
        title={ideaTitle}
        summary={ideaSummary}
        iconPath={iconPath}
        status={idea.status}
        onUpdate={handleUpdateIdea}
        onUploadIcon={handleUploadIcon}
        onDeleteIcon={handleDeleteIcon}
      />

      <CategoryCounterGrid
        categories={categories}
        selectedCategoryId={selectedCategoryId}
        onSelectCategory={handleSelectCategory}
        onAddCategory={handleAddCategory}
      />

      {visibleCategories.length === 0 ? (
        <div className={styles.stateCard}>
          <p className={styles.stateMessage}>
            No categories yet for this idea. Use &ldquo;Add category&rdquo;
            above to create one.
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
              onEditNote={handleEditNote}
              onDeleteNote={handleDeleteNote}
              onDeleteCategory={handleDeleteCategory}
            />
          ))}
        </div>
      )}
    </>
  );
}
