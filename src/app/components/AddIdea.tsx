import { Dispatch, SetStateAction } from "react";

import styles from "./AddIdea.module.css";
import { Plus } from "lucide-react";

interface AddIdeaProps {
  setIdeaAdderVisible: Dispatch<SetStateAction<boolean>>;
}

export default function AddIdea({ setIdeaAdderVisible }: AddIdeaProps) {
  return (
    <div className={styles.buttonWrapper}>
      <button
        type="button"
        aria-label="Add idea"
        className={styles.button}
        onClick={() => setIdeaAdderVisible(true)}
      >
        <Plus className={styles.icon} size={26} strokeWidth={2.25} />
      </button>
    </div>
  );
}
