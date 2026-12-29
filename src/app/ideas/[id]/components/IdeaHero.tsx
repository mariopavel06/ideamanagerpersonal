"use client";

import { ChangeEvent, SubmitEvent, useEffect, useRef, useState } from "react";
import { Camera, Lightbulb, Pencil, Sparkles, X } from "lucide-react";

import {
  ICON_ACCEPT,
  getIdeaIconUrl,
  validateIconFile,
} from "../../../../lib/idea-icons";
import type { IdeaStatus } from "../types";
import styles from "./IdeaHero.module.css";

const statusClassMap: Record<IdeaStatus, string> = {
  active: styles.statusActive,
  paused: styles.statusPaused,
  blocked: styles.statusBlocked,
  archived: "",
};

interface IdeaHeroProps {
  title: string;
  summary: string | null;
  iconPath: string | null;
  status: IdeaStatus;
  onUpdate: (updates: {
    title: string;
    summary: string | null;
  }) => Promise<string | null>;
  onUploadIcon: (file: File) => Promise<string | null>;
  onDeleteIcon: () => Promise<string | null>;
}

export default function IdeaHero({
  title,
  summary,
  iconPath,
  status,
  onUpdate,
  onUploadIcon,
  onDeleteIcon,
}: IdeaHeroProps) {
  const titleInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isEditing, setIsEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState(title);
  const [draftSummary, setDraftSummary] = useState(summary ?? "");
  const [isSaving, setIsSaving] = useState(false);
  const [isUpdatingIcon, setIsUpdatingIcon] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const iconUrl = getIdeaIconUrl(iconPath);

  useEffect(() => {
    if (isEditing) {
      titleInputRef.current?.focus();
    }
  }, [isEditing]);

  const startEditing = () => {
    setDraftTitle(title);
    setDraftSummary(summary ?? "");
    setErrorMessage(null);
    setIsEditing(true);
  };

  const cancelEditing = () => {
    if (isSaving) return;
    setIsEditing(false);
    setErrorMessage(null);
  };

  const saveChanges = async () => {
    const trimmedTitle = draftTitle.trim();
    if (!trimmedTitle || isSaving) return;

    setIsSaving(true);
    setErrorMessage(null);

    const error = await onUpdate({
      title: trimmedTitle,
      summary: draftSummary.trim() || null,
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

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || isUpdatingIcon) return;

    const validationError = validateIconFile(file);
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setIsUpdatingIcon(true);
    setErrorMessage(null);

    const error = await onUploadIcon(file);
    if (error) {
      setErrorMessage(error);
    }

    setIsUpdatingIcon(false);
  };

  const handleDeleteIconClick = async () => {
    if (!iconPath || isUpdatingIcon) return;

    setIsUpdatingIcon(true);
    setErrorMessage(null);

    const error = await onDeleteIcon();
    if (error) {
      setErrorMessage(error);
    }

    setIsUpdatingIcon(false);
  };

  return (
    <header className={styles.hero}>
      <div className={styles.heroTopRow}>
        <span className={styles.workspacePill}>
          <Sparkles size={13} strokeWidth={2} />
          <span>Idea Workspace</span>
        </span>
        <div className={styles.topRightGroup}>
          <span
            className={`${styles.statusBadge} ${statusClassMap[status] ?? ""}`}
          >
            {status}
          </span>
          {!isEditing && (
            <button
              type="button"
              className={styles.editButton}
              aria-label="Edit idea title and summary"
              title="Edit title & summary"
              onClick={startEditing}
            >
              <Pencil size={15} strokeWidth={2} />
            </button>
          )}
        </div>
      </div>

      <div className={styles.heroMainRow}>
        <div className={styles.iconContainer}>
          {isEditing ? (
            <>
              <button
                type="button"
                className={`${styles.iconBox} ${
                  isUpdatingIcon ? styles.iconBoxBusy : ""
                }`}
                onClick={() => fileInputRef.current?.click()}
                disabled={isUpdatingIcon}
                aria-label={iconUrl ? "Change idea icon" : "Upload idea icon"}
                title={iconUrl ? "Change icon" : "Upload icon"}
              >
                {iconUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={iconUrl}
                    alt={`${title} icon`}
                    width={60}
                    height={60}
                    className={styles.iconImage}
                  />
                ) : (
                  <Lightbulb
                    size={24}
                    strokeWidth={1.75}
                    className={styles.iconPlaceholder}
                  />
                )}
                <span className={styles.cameraBadge} aria-hidden="true">
                  <Camera size={12} strokeWidth={2.25} />
                </span>
              </button>

              {iconUrl && (
                <button
                  type="button"
                  className={styles.removeIconButton}
                  onClick={() => void handleDeleteIconClick()}
                  disabled={isUpdatingIcon}
                  aria-label="Remove idea icon"
                  title="Remove icon"
                >
                  <X size={12} strokeWidth={2.5} />
                </button>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept={ICON_ACCEPT}
                className={styles.hiddenFileInput}
                onChange={(e) => void handleFileChange(e)}
                disabled={isUpdatingIcon}
              />
            </>
          ) : (
            <div className={styles.iconDisplay} aria-hidden={!iconUrl}>
              {iconUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={iconUrl}
                  alt={`${title} icon`}
                  width={60}
                  height={60}
                  className={styles.iconImage}
                />
              ) : (
                <Lightbulb
                  size={24}
                  strokeWidth={1.75}
                  className={styles.iconPlaceholder}
                />
              )}
            </div>
          )}
        </div>

        <div className={styles.heroTextColumn}>
          {isEditing ? (
            <form className={styles.editForm} onSubmit={handleSubmit}>
              <input
                ref={titleInputRef}
                type="text"
                className={styles.titleInput}
                placeholder="Idea title"
                aria-label="Idea title"
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    e.preventDefault();
                    cancelEditing();
                  }
                }}
                disabled={isSaving}
                required
              />
              <textarea
                rows={3}
                className={styles.summaryTextarea}
                placeholder="Add a summary (optional)..."
                aria-label="Idea summary"
                value={draftSummary}
                onChange={(e) => setDraftSummary(e.target.value)}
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
              />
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
                  disabled={!draftTitle.trim() || isSaving}
                >
                  {isSaving ? "Saving..." : "Save"}
                </button>
              </div>
            </form>
          ) : (
            <>
              <h2 className={styles.ideaTitle}>{title}</h2>
              {summary && <p className={styles.ideaSummary}>{summary}</p>}
            </>
          )}
        </div>
      </div>

      {errorMessage && (
        <p className={styles.errorMessage} role="alert">
          {errorMessage}
        </p>
      )}
    </header>
  );
}
