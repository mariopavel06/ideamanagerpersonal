"use client";

import { useState, useEffect } from "react";
import { supabase } from "../../lib/supabase";
import { removeIdeaIconObject } from "../../lib/idea-icons";

import IdeaCard from "./IdeaCard";

import styles from "./MainIdeas.module.css";
import loadingStyles from "../loading.module.css";

interface Idea {
  id: string;
  title: string;
  summary: string | null;
  icon_path: string | null;
  status: "active" | "paused" | "blocked" | "archived";
  created_at: string;
  updated_at: string;
}

export default function MainIdeas() {
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function fetchIdeas() {
      const { data, error } = await supabase
        .from("ideas")
        .select("*")
        .order("created_at", { ascending: false });

      if (!isMounted) return;

      if (error) {
        console.error("Error fetching ideas:", error.message);
      } else {
        setIdeas(data);
      }

      setLoading(false);
    }

    fetchIdeas();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleDeleteIdea = async (ideaId: string) => {
    const previousIdeas = ideas;
    const targetIdea = ideas.find((idea) => idea.id === ideaId);
    setIdeas((prev) => prev.filter((idea) => idea.id !== ideaId));

    const { error } = await supabase.from("ideas").delete().eq("id", ideaId);

    if (error) {
      console.error("Error deleting idea:", error.message);
      setIdeas(previousIdeas);
      return;
    }

    if (targetIdea?.icon_path) {
      await removeIdeaIconObject(targetIdea.icon_path);
    }
  };

  if (loading) {
    return (
      <section
        className={styles.mainIdeas}
        aria-busy="true"
        aria-label="Loading ideas"
      >
        {[
          loadingStyles.titleLine,
          loadingStyles.titleLineWide,
          loadingStyles.titleLineShort,
        ].map((widthClass, index) => (
          <div key={index} className={loadingStyles.cardSkeleton}>
            <div className={`${loadingStyles.shimmer} ${widthClass}`} />
            <div
              className={`${loadingStyles.shimmer} ${loadingStyles.iconPlaceholder}`}
            />
          </div>
        ))}
      </section>
    );
  }

  return (
    <section className={styles.mainIdeas}>
      {ideas.map((idea) => (
        <IdeaCard
          key={idea.id}
          id={idea.id}
          text={idea.title}
          iconPath={idea.icon_path}
          onDelete={handleDeleteIdea}
        />
      ))}
    </section>
  );
}
