import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { createClient } from "../../../lib/supabase/server";
import Header from "../../components/Header";
import IdeaDetailClient from "./IdeaDetailClient";
import type { IdeaDetail } from "./types";
import styles from "./page.module.css";

export default async function IdeaDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("ideas")
    .select("*, idea_categories(*, idea_notes(*))")
    .eq("id", id)
    .maybeSingle();

  let idea: IdeaDetail | null = null;

  if (data) {
    const typedData = data as IdeaDetail;
    idea = {
      ...typedData,
      idea_categories: [...(typedData.idea_categories ?? [])]
        .sort((a, b) => a.position - b.position)
        .map((cat) => ({
          ...cat,
          idea_notes: [...(cat.idea_notes ?? [])].sort(
            (a, b) => a.position - b.position
          ),
        })),
    };
  }

  return (
    <main className={styles.page}>
      <Header />

      <div className={styles.container}>
        <Link href="/" className={styles.backLink}>
          <ArrowLeft size={18} strokeWidth={2} />
          <span>All Ideas</span>
        </Link>

        {error && (
          <div className={styles.stateCard}>
            <p className={styles.stateMessage}>
              Could not load this idea: {error.message}
            </p>
          </div>
        )}

        {!error && !idea && (
          <div className={styles.stateCard}>
            <p className={styles.stateMessage}>Idea not found.</p>
          </div>
        )}

        {!error && idea && <IdeaDetailClient idea={idea} />}
      </div>
    </main>
  );
}
