import Header from "../../components/Header";
import styles from "./loading.module.css";

export default function Loading() {
  return (
    <main className={styles.page} aria-busy="true" aria-label="Loading idea">
      <Header />

      <div className={styles.container}>
        <div className={`${styles.shimmer} ${styles.backSkeleton}`} />

        <section className={styles.heroSkeleton}>
          <div className={styles.heroTop}>
            <div className={`${styles.shimmer} ${styles.pillSkeleton}`} />
            <div className={`${styles.shimmer} ${styles.badgeSkeleton}`} />
          </div>
          <div className={`${styles.shimmer} ${styles.titleSkeleton}`} />
          <div className={`${styles.shimmer} ${styles.summaryLine}`} />
          <div className={`${styles.shimmer} ${styles.summaryLineShort}`} />
        </section>

        <div className={styles.counterGrid}>
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className={styles.counterSkeleton}>
              <div
                className={`${styles.shimmer} ${styles.counterLabelSkeleton}`}
              />
              <div
                className={`${styles.shimmer} ${styles.counterNumSkeleton}`}
              />
            </div>
          ))}
        </div>

        <section className={styles.wrapperSkeleton}>
          <div className={styles.wrapperHeader}>
            <div
              className={`${styles.shimmer} ${styles.wrapperTitleSkeleton}`}
            />
            <div className={`${styles.shimmer} ${styles.counterNumSkeleton}`} />
          </div>
          <div className={`${styles.shimmer} ${styles.noteCardSkeleton}`} />
          <div className={`${styles.shimmer} ${styles.noteCardSkeleton}`} />
        </section>
      </div>
    </main>
  );
}
