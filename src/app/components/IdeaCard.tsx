import Link from "next/link";
import { ChevronRight } from "lucide-react";

import styles from "./IdeaCard.module.css";

interface IdeaCardProps {
  id: string;
  text: string;
}

export default function IdeaCard({ id, text }: IdeaCardProps) {
  return (
    <Link href={`/ideas/${id}`} className={styles.ideaCard}>
      <div className={styles.ideaCardShownByDefault}>
        <p className={styles.ideaCardText}>{text}</p>
        <ChevronRight
          className={styles.ideaCardArrow}
          size={20}
          strokeWidth={2}
        />
      </div>
    </Link>
  );
}
