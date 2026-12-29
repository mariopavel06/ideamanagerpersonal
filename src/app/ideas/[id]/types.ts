export type IdeaStatus = "active" | "paused" | "blocked" | "archived";

export interface IdeaNote {
  id: string;
  category_id: string;
  title: string | null;
  content: string;
  is_done: boolean;
  position: number;
  created_at: string;
  updated_at: string;
}

export interface IdeaCategory {
  id: string;
  idea_id: string;
  name: string;
  position: number;
  created_at: string;
  idea_notes: IdeaNote[];
}

export interface IdeaDetail {
  id: string;
  title: string;
  summary: string | null;
  icon_path: string | null;
  status: IdeaStatus;
  created_at: string;
  updated_at: string;
  idea_categories: IdeaCategory[];
}
