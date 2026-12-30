import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";
import { z } from "zod";

import { createClient } from "../../../lib/supabase/server";

const DEFAULT_SUGGESTION_COUNT = 3;
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.1-flash-lite";

const RequestBodySchema = z.object({
  ideaId: z.string().uuid(),
  categoryId: z.string().uuid().nullable().optional(),
  prompt: z.string().trim().min(1).max(600),
  language: z.enum(["en", "ro"]).default("en"),
});

const GeminiOutputSchema = z.object({
  reply: z.string().describe("One short sentence summarizing the suggestions"),
  suggestions: z
    .array(
      z.object({
        title: z.string().describe("Short title (2-6 words)"),
        summary: z
          .string()
          .describe("Concise actionable summary (1-2 sentences)"),
        categoryName: z
          .string()
          .describe("Exact category name from the provided categories"),
      })
    )
    .describe("List of distinct sub-idea suggestions"),
});

function extractSuggestionCount(prompt: string): number {
  const match = prompt.match(/\b(\d+)\b/);
  if (!match) return DEFAULT_SUGGESTION_COUNT;

  const parsed = Number.parseInt(match[1], 10);
  if (Number.isNaN(parsed) || parsed < 1 || parsed >= 5) {
    return DEFAULT_SUGGESTION_COUNT;
  }

  return parsed;
}

interface IdeaRow {
  id: string;
  title: string;
  summary: string | null;
  idea_categories: Array<{
    id: string;
    name: string;
    position: number;
    idea_notes: Array<{
      title: string | null;
      content: string;
    }>;
  }>;
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();

  if (!claimsData?.claims) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "GEMINI_API_KEY is not configured on the server." },
      { status: 500 }
    );
  }

  let parsedBody: z.infer<typeof RequestBodySchema>;
  try {
    const raw = await request.json();
    parsedBody = RequestBodySchema.parse(raw);
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }

  const { ideaId, categoryId, prompt, language } = parsedBody;
  const outputLanguage = language === "ro" ? "Romanian" : "English";

  const { data, error: dbError } = await supabase
    .from("ideas")
    .select(
      "id, title, summary, idea_categories(id, name, position, idea_notes(title, content))"
    )
    .eq("id", ideaId)
    .maybeSingle();

  if (dbError) {
    return NextResponse.json({ error: dbError.message }, { status: 500 });
  }

  if (!data) {
    return NextResponse.json({ error: "Idea not found." }, { status: 404 });
  }

  const idea = data as IdeaRow;
  const categories = [...(idea.idea_categories ?? [])].sort(
    (a, b) => a.position - b.position
  );

  if (categories.length === 0) {
    return NextResponse.json(
      { error: "Add at least one category to this idea first." },
      { status: 400 }
    );
  }

  const targetCategory = categoryId
    ? categories.find((cat) => cat.id === categoryId) ?? null
    : null;

  if (categoryId && !targetCategory) {
    return NextResponse.json(
      { error: "Selected category not found on this idea." },
      { status: 404 }
    );
  }

  const count = extractSuggestionCount(prompt);

  const scopedCategories = targetCategory ? [targetCategory] : categories;
  const existingSnippets = scopedCategories
    .flatMap((cat) =>
      (cat.idea_notes ?? []).map((note) => {
        const snippet = note.title
          ? `${note.title}: ${note.content}`
          : note.content;
        return targetCategory
          ? snippet.slice(0, 90)
          : `[${cat.name}] ${snippet.slice(0, 80)}`;
      })
    )
    .slice(0, 25);

  const contextLines = [
    `Idea: ${idea.title}${idea.summary ? ` — ${idea.summary.slice(0, 200)}` : ""}`,
    targetCategory
      ? `Target category: ${targetCategory.name}`
      : `Categories: ${categories.map((c) => c.name).join(", ")}`,
    existingSnippets.length > 0
      ? `Existing (avoid repeating): ${existingSnippets.join(" | ")}`
      : "Existing: none",
    `Request: ${prompt}`,
  ];

  try {
    const ai = new GoogleGenAI({ apiKey });

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: contextLines.join("\n"),
      config: {
        systemInstruction: `Generate exactly ${count} distinct, concise sub-ideas for the given parent idea and category. Do not repeat existing ideas. Write reply, title, and summary in ${outputLanguage}. Keep categoryName matching the provided category name. Output JSON only.`,
        responseMimeType: "application/json",
        responseJsonSchema: z.toJSONSchema(GeminiOutputSchema),
        temperature: 0.7,
      },
    });

    if (!response.text) {
      throw new Error("Empty response from Gemini.");
    }

    const parsedOutput = GeminiOutputSchema.parse(JSON.parse(response.text));

    const suggestions = parsedOutput.suggestions.slice(0, count).map((item, idx) => {
      const matchedCategory =
        targetCategory ??
        categories.find(
          (cat) =>
            cat.name.toLowerCase() === item.categoryName.trim().toLowerCase()
        ) ??
        categories[0];

      return {
        id: `${Date.now()}-${idx}`,
        title: item.title.trim(),
        summary: item.summary.trim(),
        categoryId: matchedCategory.id,
        categoryName: matchedCategory.name,
      };
    });

    return NextResponse.json({
      reply: parsedOutput.reply.trim(),
      suggestions,
    });
  } catch (error) {
    console.error("Gemini API error:", error);
    const message =
      error instanceof Error
        ? error.message
        : "Failed to generate suggestions.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
