"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRight, Lightbulb, Trash2, X } from "lucide-react";

import { getIdeaIconUrl } from "../../lib/idea-icons";
import styles from "./IdeaCard.module.css";

interface IdeaCardProps {
  id: string;
  text: string;
  iconPath?: string | null;
  onDelete: (id: string) => void;
}

export default function IdeaCard({
  id,
  text,
  iconPath,
  onDelete,
}: IdeaCardProps) {
  const [confirming, setConfirming] = useState(false);
  const iconUrl = getIdeaIconUrl(iconPath);

  return (
    <article className={styles.ideaCard}>
      <Link href={`/ideas/${id}`} className={styles.cardLink}>
        <div className={styles.cardMain}>
          <div className={styles.iconBox} aria-hidden="true">
            {iconUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={iconUrl}
                alt=""
                width={42}
                height={42}
                loading="lazy"
                decoding="async"
                className={styles.iconImage}
              />
            ) : (
              <Lightbulb
                size={18}
                strokeWidth={1.75}
                className={styles.iconPlaceholder}
              />
            )}
          </div>
          <p className={styles.ideaCardText}>{text}</p>
        </div>

        {!confirming && (
          <ChevronRight
            className={styles.ideaCardArrow}
            size={20}
            strokeWidth={2}
          />
        )}
      </Link>

      <div className={styles.actions}>
        {confirming ? (
          <>
            <button
              type="button"
              className={styles.confirmDeleteButton}
              onClick={() => onDelete(id)}
            >
              Delete
            </button>
            <button
              type="button"
              className={styles.iconButton}
              aria-label="Cancel delete"
              onClick={() => setConfirming(false)}
            >
              <X size={16} strokeWidth={2} />
            </button>
          </>
        ) : (
          <button
            type="button"
            className={styles.iconButton}
            aria-label={`Delete ${text}`}
            title="Delete idea"
            onClick={() => setConfirming(true)}
          >
            <Trash2 size={17} strokeWidth={2} />
          </button>
        )}
      </div>
    </article>
  );
}
