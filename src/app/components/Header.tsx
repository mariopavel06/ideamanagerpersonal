import styles from "./Header.module.css";
import { Lightbulb } from "lucide-react";

export default function Header() {
  return (
    <header className={styles.header}>
      <div className={styles.titleIconGroup}>
        <Lightbulb
          size={24}
          color="var(--text-primary)"
          strokeWidth={2}
        />
        <h1 className={styles.mainTitle}>Ideas Manager</h1>
      </div>
      <h4 className={styles.subtitle}>Pavel Mario</h4>
    </header>
  );
}
