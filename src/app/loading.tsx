import Header from "./components/Header";
import styles from "./loading.module.css";

export default function Loading() {
  return (
    <main className={styles.page} aria-busy="true" aria-label="Loading ideas">
      <Header />
      <section className={styles.list}>
        <div className={styles.cardSkeleton}>
          <div className={`${styles.shimmer} ${styles.titleLine}`} />
          <div className={`${styles.shimmer} ${styles.iconPlaceholder}`} />
        </div>
        <div className={styles.cardSkeleton}>
          <div className={`${styles.shimmer} ${styles.titleLineWide}`} />
          <div className={`${styles.shimmer} ${styles.iconPlaceholder}`} />
        </div>
        <div className={styles.cardSkeleton}>
          <div className={`${styles.shimmer} ${styles.titleLineShort}`} />
          <div className={`${styles.shimmer} ${styles.iconPlaceholder}`} />
        </div>
        <div className={styles.cardSkeleton}>
          <div className={`${styles.shimmer} ${styles.titleLine}`} />
          <div className={`${styles.shimmer} ${styles.iconPlaceholder}`} />
        </div>
      </section>
    </main>
  );
}
