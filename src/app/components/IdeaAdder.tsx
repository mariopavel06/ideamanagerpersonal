"use client";

import { ChangeEvent, SubmitEvent, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ImagePlus, Lightbulb, Plus, Trash2, X } from "lucide-react";

import { supabase } from "../../lib/supabase";
import {
  ICON_ACCEPT,
  uploadIdeaIcon,
  validateIconFile,
} from "../../lib/idea-icons";
import styles from "./IdeaAdder.module.css";

const DEFAULT_CATEGORIES = [
  "Social",
  "Financial",
  "Collaborations",
  "Future Improvements",
];

interface IdeaAdderProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function IdeaAdder({ isOpen, onClose }: IdeaAdderProps) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const categoryInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [iconFile, setIconFile] = useState<File | null>(null);
  const [iconPreviewUrl, setIconPreviewUrl] = useState<string | null>(null);
  const [categories, setCategories] = useState<string[]>(DEFAULT_CATEGORIES);
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [customCategory, setCustomCategory] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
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

  useEffect(() => {
    if (isAddingCategory) {
      categoryInputRef.current?.focus();
    }
  }, [isAddingCategory]);

  useEffect(() => {
    return () => {
      if (iconPreviewUrl) {
        URL.revokeObjectURL(iconPreviewUrl);
      }
    };
  }, [iconPreviewUrl]);

  const clearSelectedIcon = () => {
    if (iconPreviewUrl) {
      URL.revokeObjectURL(iconPreviewUrl);
    }
    setIconFile(null);
    setIconPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleIconChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validationError = validateIconFile(file);
    if (validationError) {
      setErrorMessage(validationError);
      e.target.value = "";
      return;
    }

    if (iconPreviewUrl) {
      URL.revokeObjectURL(iconPreviewUrl);
    }

    setErrorMessage(null);
    setIconFile(file);
    setIconPreviewUrl(URL.createObjectURL(file));
  };

  const resetForm = () => {
    setTitle("");
    setSummary("");
    clearSelectedIcon();
    setCategories(DEFAULT_CATEGORIES);
    setIsAddingCategory(false);
    setCustomCategory("");
    setErrorMessage(null);
  };

  const handleClose = () => {
    if (isSubmitting) return;
    resetForm();
    onClose();
  };

  const handleAddCategory = () => {
    const trimmed = customCategory.trim();
    if (!trimmed) {
      setIsAddingCategory(false);
      setCustomCategory("");
      return;
    }

    const exists = categories.some(
      (category) => category.toLowerCase() === trimmed.toLowerCase()
    );

    if (!exists) {
      setCategories((prev) => [...prev, trimmed]);
    }

    setCustomCategory("");
    setIsAddingCategory(false);
  };

  const handleRemoveCategory = (categoryToRemove: string) => {
    setCategories((prev) =>
      prev.filter((category) => category !== categoryToRemove)
    );
  };

  const handleSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();

    const trimmedTitle = title.trim();
    if (!trimmedTitle || isSubmitting) return;

    const pendingCategory = customCategory.trim();
    const finalCategories =
      pendingCategory &&
      !categories.some(
        (category) => category.toLowerCase() === pendingCategory.toLowerCase()
      )
        ? [...categories, pendingCategory]
        : categories;

    setIsSubmitting(true);
    setErrorMessage(null);

    const { data: createdIdea, error: ideaError } = await supabase
      .from("ideas")
      .insert({
        title: trimmedTitle,
        summary: summary.trim() || null,
      })
      .select("id")
      .single();

    if (ideaError || !createdIdea) {
      console.error("Error inserting idea:", ideaError?.message);
      setErrorMessage(ideaError?.message ?? "Failed to create idea.");
      setIsSubmitting(false);
      return;
    }

    if (finalCategories.length > 0) {
      const { error: categoriesError } = await supabase
        .from("idea_categories")
        .insert(
          finalCategories.map((name, index) => ({
            idea_id: createdIdea.id,
            name,
            position: index,
          }))
        );

      if (categoriesError) {
        console.error(
          "Error inserting idea categories:",
          categoriesError.message
        );
        setErrorMessage(
          `Idea was created, but categories failed to save: ${categoriesError.message}`
        );
        setIsSubmitting(false);
        return;
      }
    }

    if (iconFile) {
      try {
        await uploadIdeaIcon(createdIdea.id, iconFile);
      } catch (uploadErr) {
        console.error("Error uploading idea icon:", uploadErr);
        // Idea and categories already succeeded; proceed to the idea page where icon can be retried
      }
    }

    setIsSubmitting(false);
    resetForm();
    onClose();
    router.push(`/ideas/${createdIdea.id}`);
  };

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      onCancel={(e) => {
        e.preventDefault();
        handleClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className={styles.content}>
        <div className={styles.header}>
          <div className={styles.titleGroup}>
            <Lightbulb size={18} strokeWidth={2} className={styles.titleIcon} />
            <h2 className={styles.title}>New Idea</h2>
          </div>
          <button
            type="button"
            aria-label="Close"
            className={styles.closeButton}
            onClick={handleClose}
            disabled={isSubmitting}
          >
            <X size={18} strokeWidth={2} />
          </button>
        </div>

        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.field}>
            <span className={styles.label}>
              Icon <span className={styles.optional}>(optional)</span>
            </span>
            <div className={styles.iconPickerRow}>
              <button
                type="button"
                className={styles.iconPreviewBox}
                onClick={() => fileInputRef.current?.click()}
                disabled={isSubmitting}
                aria-label={iconPreviewUrl ? "Change icon" : "Upload icon"}
              >
                {iconPreviewUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={iconPreviewUrl}
                    alt="Selected idea icon preview"
                    width={54}
                    height={54}
                    className={styles.iconPreviewImage}
                  />
                ) : (
                  <ImagePlus
                    size={22}
                    strokeWidth={1.75}
                    className={styles.iconPlaceholder}
                  />
                )}
              </button>

              <div className={styles.iconPickerActions}>
                <button
                  type="button"
                  className={styles.iconActionButton}
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isSubmitting}
                >
                  {iconPreviewUrl ? "Change icon" : "Upload icon"}
                </button>
                {iconPreviewUrl && (
                  <button
                    type="button"
                    className={styles.iconRemoveButton}
                    onClick={clearSelectedIcon}
                    disabled={isSubmitting}
                    aria-label="Remove selected icon"
                  >
                    <Trash2 size={15} strokeWidth={2} />
                  </button>
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept={ICON_ACCEPT}
                className={styles.hiddenFileInput}
                onChange={handleIconChange}
                disabled={isSubmitting}
              />
            </div>
          </div>

          <div className={styles.field}>
            <label htmlFor="idea-title" className={styles.label}>
              Title
            </label>
            <input
              id="idea-title"
              type="text"
              placeholder="Give your idea a title"
              className={styles.input}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={isSubmitting}
              required
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="idea-summary" className={styles.label}>
              Summary <span className={styles.optional}>(optional)</span>
            </label>
            <textarea
              id="idea-summary"
              rows={3}
              placeholder="General state or overview of the idea..."
              className={styles.textarea}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              disabled={isSubmitting}
            />
          </div>

          <div className={styles.field}>
            <span className={styles.label}>Categories</span>
            <div className={styles.categoryList}>
              {categories.map((category) => (
                <span key={category} className={styles.categoryChip}>
                  <span className={styles.categoryChipText}>{category}</span>
                  <button
                    type="button"
                    aria-label={`Remove ${category}`}
                    className={styles.removeCategoryButton}
                    onClick={() => handleRemoveCategory(category)}
                    disabled={isSubmitting}
                  >
                    <X size={13} strokeWidth={2.25} />
                  </button>
                </span>
              ))}

              {!isAddingCategory && (
                <button
                  type="button"
                  aria-label="Add category"
                  className={styles.addCategoryButton}
                  onClick={() => setIsAddingCategory(true)}
                  disabled={isSubmitting}
                >
                  <Plus size={15} strokeWidth={2.25} />
                </button>
              )}
            </div>

            {isAddingCategory && (
              <div className={styles.customCategoryRow}>
                <input
                  ref={categoryInputRef}
                  type="text"
                  placeholder="New category name"
                  className={styles.customCategoryInput}
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddCategory();
                    } else if (e.key === "Escape") {
                      e.preventDefault();
                      e.stopPropagation();
                      setCustomCategory("");
                      setIsAddingCategory(false);
                    }
                  }}
                  disabled={isSubmitting}
                />
                <button
                  type="button"
                  aria-label="Confirm category"
                  className={styles.confirmCategoryButton}
                  onClick={handleAddCategory}
                  disabled={isSubmitting || !customCategory.trim()}
                >
                  <Check size={16} strokeWidth={2.25} />
                </button>
                <button
                  type="button"
                  aria-label="Cancel adding category"
                  className={styles.cancelCategoryButton}
                  onClick={() => {
                    setCustomCategory("");
                    setIsAddingCategory(false);
                  }}
                  disabled={isSubmitting}
                >
                  <X size={16} strokeWidth={2} />
                </button>
              </div>
            )}
          </div>

          {errorMessage && (
            <p className={styles.errorMessage} role="alert">
              {errorMessage}
            </p>
          )}

          <div className={styles.actions}>
            <button
              type="button"
              className={styles.cancelButton}
              onClick={handleClose}
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className={styles.submitButton}
              disabled={!title.trim() || isSubmitting}
            >
              {isSubmitting ? "Creating..." : "Add Idea"}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
