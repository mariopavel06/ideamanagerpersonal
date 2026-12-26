import { Sparkles } from "lucide-react";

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
  status: IdeaStatus;
}

export default function IdeaHero({ title, summary, status }: IdeaHeroProps) {
  return (
    <header className={styles.hero}>
      <div className={styles.heroTopRow}>
        <span className={styles.workspacePill}>
          <Sparkles size={13} strokeWidth={2} />
          <span>Idea Workspace</span>
        </span>
        <span
          className={`${styles.statusBadge} ${statusClassMap[status] ?? ""}`}
        >
          {status}
        </span>
      </div>

      <h2 className={styles.ideaTitle}>{title}</h2>

      {summary && <p className={styles.ideaSummary}>{summary}</p>}
    </header>
  );
}
