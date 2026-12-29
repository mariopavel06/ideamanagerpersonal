import { createAdminClient, getOwnerUserId } from "./supabase/admin";

export type IdeaStatus = "active" | "paused" | "blocked" | "archived";

export const DEFAULT_CATEGORIES = [
  "Social",
  "Financial",
  "Collaborations",
  "Future Improvements",
];

function deduplicateCategories(names: string[]): string[] {
  const unique: string[] = [];

  for (const raw of names) {
    const trimmed = raw.trim();
    if (
      trimmed &&
      !unique.some((existing) => existing.toLowerCase() === trimmed.toLowerCase())
    ) {
      unique.push(trimmed);
    }
  }

  return unique;
}

export async function listUserIdeas(status?: IdeaStatus) {
  const supabase = createAdminClient();
  const userId = getOwnerUserId();

  let query = supabase
    .from("ideas")
    .select(
      "id, title, summary, status, created_at, updated_at, idea_categories(id, name, position, idea_notes(id, is_done))"
    )
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (status) {
    query = query.eq("status", status);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);

  return (data ?? []).map((idea) => ({
    id: idea.id,
    title: idea.title,
    summary: idea.summary,
    status: idea.status,
    created_at: idea.created_at,
    updated_at: idea.updated_at,
    categories: [...(idea.idea_categories ?? [])]
      .sort((a, b) => a.position - b.position)
      .map((cat) => ({
        id: cat.id,
        name: cat.name,
        note_count: (cat.idea_notes ?? []).length,
        done_count: (cat.idea_notes ?? []).filter((n) => n.is_done).length,
      })),
  }));
}

export async function getUserIdea(ideaId: string) {
  const supabase = createAdminClient();
  const userId = getOwnerUserId();

  const { data, error } = await supabase
    .from("ideas")
    .select("*, idea_categories(*, idea_notes(*))")
    .eq("id", ideaId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) throw new Error(`Idea "${ideaId}" not found.`);

  return {
    ...data,
    idea_categories: [...(data.idea_categories ?? [])]
      .sort((a, b) => a.position - b.position)
      .map((cat) => ({
        ...cat,
        idea_notes: [...(cat.idea_notes ?? [])].sort(
          (a, b) => a.position - b.position
        ),
      })),
  };
}

export async function createIdeaWithCategories(input: {
  title: string;
  summary?: string;
  categories?: string[];
}) {
  const supabase = createAdminClient();
  const userId = getOwnerUserId();

  const title = input.title.trim();
  if (!title) {
    throw new Error("Idea title cannot be empty.");
  }

  const categories = deduplicateCategories(
    input.categories && input.categories.length > 0
      ? input.categories
      : DEFAULT_CATEGORIES
  );

  const { data: idea, error: ideaError } = await supabase
    .from("ideas")
    .insert({
      user_id: userId,
      title,
      summary: input.summary?.trim() || null,
    })
    .select("id, title, summary, status, created_at")
    .single();

  if (ideaError || !idea) {
    throw new Error(ideaError?.message ?? "Failed to create idea.");
  }

  if (categories.length > 0) {
    const { error: catError } = await supabase.from("idea_categories").insert(
      categories.map((name, index) => ({
        idea_id: idea.id,
        name,
        position: index,
      }))
    );

    if (catError) {
      throw new Error(
        `Idea created (${idea.id}), but categories failed: ${catError.message}`
      );
    }
  }

  return {
    idea,
    categories,
    path: `/ideas/${idea.id}`,
  };
}

export async function updateUserIdea(input: {
  ideaId: string;
  title?: string;
  summary?: string | null;
  status?: IdeaStatus;
}) {
  const supabase = createAdminClient();
  const userId = getOwnerUserId();

  const updates: Record<string, string | null> = {};
  if (input.title !== undefined) {
    const trimmed = input.title.trim();
    if (!trimmed) throw new Error("Idea title cannot be empty.");
    updates.title = trimmed;
  }
  if (input.summary !== undefined) {
    updates.summary = input.summary === null ? null : input.summary.trim() || null;
  }
  if (input.status !== undefined) {
    updates.status = input.status;
  }

  if (Object.keys(updates).length === 0) {
    throw new Error("Provide at least one field to update (title, summary, or status).");
  }

  const { data, error } = await supabase
    .from("ideas")
    .update(updates)
    .eq("id", input.ideaId)
    .eq("user_id", userId)
    .select("id, title, summary, status, updated_at")
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) throw new Error(`Idea "${input.ideaId}" not found.`);

  return data;
}

export async function addCategoryToIdea(input: {
  ideaId: string;
  name: string;
}) {
  const supabase = createAdminClient();
  const userId = getOwnerUserId();

  const trimmedName = input.name.trim();
  if (!trimmedName) throw new Error("Category name cannot be empty.");

  const { data: idea, error: ideaError } = await supabase
    .from("ideas")
    .select("id, idea_categories(id, name, position)")
    .eq("id", input.ideaId)
    .eq("user_id", userId)
    .maybeSingle();

  if (ideaError) throw new Error(ideaError.message);
  if (!idea) throw new Error(`Idea "${input.ideaId}" not found.`);

  const existing = (idea.idea_categories ?? []).find(
    (c) => c.name.toLowerCase() === trimmedName.toLowerCase()
  );
  if (existing) {
    throw new Error(`Category "${existing.name}" already exists on this idea.`);
  }

  const nextPosition =
    (idea.idea_categories ?? []).length > 0
      ? Math.max(...idea.idea_categories.map((c) => c.position)) + 1
      : 0;

  const { data: category, error: insertError } = await supabase
    .from("idea_categories")
    .insert({
      idea_id: idea.id,
      name: trimmedName,
      position: nextPosition,
    })
    .select("id, idea_id, name, position, created_at")
    .single();

  if (insertError || !category) {
    throw new Error(insertError?.message ?? "Failed to create category.");
  }

  return category;
}

export async function addNoteToIdeaCategory(input: {
  ideaId: string;
  categoryName: string;
  title?: string;
  content: string;
}) {
  const supabase = createAdminClient();
  const userId = getOwnerUserId();

  const trimmedContent = input.content.trim();
  if (!trimmedContent) throw new Error("Note content cannot be empty.");

  const { data: idea, error: ideaError } = await supabase
    .from("ideas")
    .select("id, idea_categories(id, name, idea_notes(position))")
    .eq("id", input.ideaId)
    .eq("user_id", userId)
    .maybeSingle();

  if (ideaError) throw new Error(ideaError.message);
  if (!idea) throw new Error(`Idea "${input.ideaId}" not found.`);

  const match = (idea.idea_categories ?? []).find(
    (c) => c.name.toLowerCase() === input.categoryName.trim().toLowerCase()
  );

  if (!match) {
    const available = (idea.idea_categories ?? [])
      .map((c) => c.name)
      .join(", ");
    throw new Error(
      `Category "${input.categoryName}" not found. Available categories: ${available || "none"}.`
    );
  }

  const notes = match.idea_notes ?? [];
  const nextPosition =
    notes.length > 0 ? Math.max(...notes.map((n) => n.position)) + 1 : 0;

  const { data: note, error: noteError } = await supabase
    .from("idea_notes")
    .insert({
      category_id: match.id,
      title: input.title?.trim() || null,
      content: trimmedContent,
      position: nextPosition,
    })
    .select("id, category_id, title, content, is_done, position, created_at")
    .single();

  if (noteError || !note) {
    throw new Error(noteError?.message ?? "Failed to add note.");
  }

  return {
    category: match.name,
    note,
  };
}

export async function toggleUserNoteDone(input: {
  noteId: string;
  isDone: boolean;
}) {
  const supabase = createAdminClient();
  const userId = getOwnerUserId();

  const { data: existing, error: fetchError } = await supabase
    .from("idea_notes")
    .select("id, idea_categories!inner(idea_id, ideas!inner(user_id))")
    .eq("id", input.noteId)
    .eq("idea_categories.ideas.user_id", userId)
    .maybeSingle();

  if (fetchError) throw new Error(fetchError.message);
  if (!existing) throw new Error(`Note "${input.noteId}" not found.`);

  const { data, error } = await supabase
    .from("idea_notes")
    .update({ is_done: input.isDone })
    .eq("id", input.noteId)
    .select("id, content, is_done, updated_at")
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? "Failed to update note.");
  }

  return data;
}

export async function deleteUserNote(noteId: string) {
  const supabase = createAdminClient();
  const userId = getOwnerUserId();

  const { data: existing, error: fetchError } = await supabase
    .from("idea_notes")
    .select("id, content, idea_categories!inner(idea_id, ideas!inner(user_id))")
    .eq("id", noteId)
    .eq("idea_categories.ideas.user_id", userId)
    .maybeSingle();

  if (fetchError) throw new Error(fetchError.message);
  if (!existing) throw new Error(`Note "${noteId}" not found.`);

  const { error } = await supabase.from("idea_notes").delete().eq("id", noteId);
  if (error) throw new Error(error.message);

  return { deleted: true, id: noteId, content: existing.content };
}
