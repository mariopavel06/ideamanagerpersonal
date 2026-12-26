import type { IdeaCategory } from "../types";
import CategoryIcon from "./CategoryIcon";
import styles from "./CategoryCounterGrid.module.css";

interface CategoryCounterGridProps {
  categories: IdeaCategory[];
  selectedCategoryId: string | null;
  onSelectCategory: (categoryId: string) => void;
}

export default function CategoryCounterGrid({
  categories,
  selectedCategoryId,
  onSelectCategory,
}: CategoryCounterGridProps) {
  if (categories.length === 0) return null;

  return (
    <section className={styles.grid} aria-label="Idea categories summary">
      {categories.map((category) => {
        const isSelected = selectedCategoryId === category.id;
        return (
          <button
            key={category.id}
            type="button"
            className={`${styles.counterCard} ${
              isSelected ? styles.counterCardSelected : ""
            }`}
            aria-pressed={isSelected}
            onClick={() => onSelectCategory(category.id)}
          >
            <div className={styles.leftGroup}>
              <span className={styles.iconBox}>
                <CategoryIcon name={category.name} size={15} />
              </span>
              <span className={styles.name}>{category.name}</span>
            </div>
            <span className={styles.countBadge}>
              {category.idea_notes.length}
            </span>
          </button>
        );
      })}
    </section>
  );
}
