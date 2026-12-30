"use client";

import { SubmitEvent, useState } from "react";
import Image from "next/image";
import { Loader2, SendHorizontal } from "lucide-react";

import type { IdeaCategory, IdeaNote } from "../types";
import CategoryIcon from "./CategoryIcon";
import GeminiSuggestionsDialog, {
  type GeminiSuggestion,
} from "./GeminiSuggestionsDialog";
import styles from "./GeminiAssistant.module.css";

interface GeminiAssistantProps {
  ideaId: string;
  categories: IdeaCategory[];
  onAddSuggestion: (
    categoryId: string,
    input: { id: string; title: string; content: string }
  ) => Promise<{ note: IdeaNote | null; error: string | null }>;
  onRemoveSuggestion: (
    categoryId: string,
    noteId: string
  ) => Promise<string | null>;
}

export default function GeminiAssistant({
  ideaId,
  categories,
  onAddSuggestion,
  onRemoveSuggestion,
}: GeminiAssistantProps) {
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("all");
  const [language, setLanguage] = useState<"en" | "ro">("en");
  const [prompt, setPrompt] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [batchId, setBatchId] = useState(0);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [replyText, setReplyText] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<GeminiSuggestion[]>([]);

  const selectedCategory =
    selectedCategoryId === "all"
      ? null
      : categories.find((cat) => cat.id === selectedCategoryId) ?? null;

  const effectiveCategoryId = selectedCategory ? selectedCategory.id : "all";

  const handleSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmedPrompt = prompt.trim();
    if (!trimmedPrompt || isLoading) return;

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const res = await fetch("/api/gemini", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ideaId,
          categoryId:
            effectiveCategoryId === "all" ? null : effectiveCategoryId,
          prompt: trimmedPrompt,
          language,
        }),
      });

      const data = (await res.json().catch(() => null)) as {
        reply?: string;
        suggestions?: GeminiSuggestion[];
        error?: string;
      } | null;

      if (!res.ok) {
        throw new Error(
          data?.error ?? `Request failed with status ${res.status}`
        );
      }

      setReplyText(data?.reply ?? null);
      setSuggestions(data?.suggestions ?? []);
      setBatchId((prev) => prev + 1);
      setDialogOpen(true);
      setPrompt("");
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Could not reach Gemini Assistant."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section className={styles.wrapper} aria-label="Gemini Assistant">
      <div className={styles.header}>
        <div className={styles.titleGroup}>
          <span className={styles.iconBox}>
            <Image
              src="/gemini-icon.png"
              alt="Gemini"
              width={22}
              height={22}
              className={styles.geminiIcon}
            />
          </span>
          <h3 className={styles.title}>Gemini Assistant</h3>
        </div>

        <div className={styles.headerControls}>
          <div
            className={styles.languageSwitch}
            role="radiogroup"
            aria-label="Output language"
          >
            <button
              type="button"
              role="radio"
              aria-checked={language === "en"}
              aria-label="English"
              className={`${styles.langOption} ${
                language === "en" ? styles.langOptionActive : ""
              }`}
              onClick={() => setLanguage("en")}
              disabled={isLoading}
            >
              EN
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={language === "ro"}
              aria-label="Romanian"
              className={`${styles.langOption} ${
                language === "ro" ? styles.langOptionActive : ""
              }`}
              onClick={() => setLanguage("ro")}
              disabled={isLoading}
            >
              RO
            </button>
          </div>
          <span className={styles.scopeBadge}>
            {selectedCategory ? selectedCategory.name : "All"}
          </span>
        </div>
      </div>

      <form className={styles.form} onSubmit={handleSubmit}>
        <div className={styles.group}>
          <span className={styles.label}>Category focus</span>
          <div
            className={styles.categorySelector}
            role="radiogroup"
            aria-label="Select category for Gemini Assistant"
          >
            <button
              type="button"
              role="radio"
              aria-checked={effectiveCategoryId === "all"}
              className={`${styles.categoryPill} ${
                effectiveCategoryId === "all" ? styles.categoryPillActive : ""
              }`}
              onClick={() => setSelectedCategoryId("all")}
              disabled={isLoading}
            >
              All
            </button>

            {categories.map((category) => {
              const isSelected = effectiveCategoryId === category.id;
              return (
                <button
                  key={category.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  className={`${styles.categoryPill} ${
                    isSelected ? styles.categoryPillActive : ""
                  }`}
                  onClick={() => setSelectedCategoryId(category.id)}
                  disabled={isLoading}
                >
                  <CategoryIcon name={category.name} size={14} />
                  <span>{category.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className={styles.group}>
          <label htmlFor="gemini-prompt" className={styles.label}>
            Ask Gemini Assistant
          </label>
          <div className={styles.inputRow}>
            <input
              id="gemini-prompt"
              className={styles.input}
              type="text"
              placeholder={
                selectedCategory
                  ? `Ask for ${selectedCategory.name} ideas (e.g. "2 viral reels")...`
                  : 'Ask for ideas (e.g. "4 growth ideas")...'
              }
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              disabled={isLoading}
              required
            />
            <button
              type="submit"
              className={styles.submitButton}
              aria-label="Send prompt to Gemini"
              disabled={!prompt.trim() || isLoading}
            >
              {isLoading ? (
                <Loader2 size={17} strokeWidth={2.25} className={styles.spin} />
              ) : (
                <SendHorizontal size={17} strokeWidth={2.25} />
              )}
            </button>
          </div>
        </div>

        {errorMessage && (
          <p className={styles.errorMessage} role="alert">
            {errorMessage}
          </p>
        )}

        {suggestions.length > 0 && !dialogOpen && (
          <button
            type="button"
            className={styles.reopenButton}
            onClick={() => setDialogOpen(true)}
          >
            View last {suggestions.length} suggestions
          </button>
        )}
      </form>

      <GeminiSuggestionsDialog
        key={batchId}
        isOpen={dialogOpen}
        reply={replyText}
        suggestions={suggestions}
        onClose={() => setDialogOpen(false)}
        onAddSuggestion={onAddSuggestion}
        onRemoveSuggestion={onRemoveSuggestion}
      />
    </section>
  );
}
