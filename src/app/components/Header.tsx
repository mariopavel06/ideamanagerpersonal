import styles from "./Header.module.css";
import { Lightbulb, LogOut } from "lucide-react";

export default function Header() {
  return (
    <header className={styles.header}>
      <div className={styles.titleIconGroup}>
        <Lightbulb
          className={styles.logoIcon}
          size={22}
          color="var(--text-primary)"
          strokeWidth={2}
        />
        <h1 className={styles.mainTitle}>Ideas Manager</h1>
      </div>

      <p className={styles.subtitle}>Pavel Mario</p>

      <form
        action="/auth/signout"
        method="post"
        className={styles.signOutForm}
      >
        <button
          type="submit"
          className={styles.signOutButton}
          aria-label="Sign out"
          title="Sign out"
        >
          <LogOut size={18} strokeWidth={2} />
        </button>
      </form>
    </header>
  );
}
