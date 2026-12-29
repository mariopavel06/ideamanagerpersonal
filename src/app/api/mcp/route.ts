import { timingSafeEqual } from "crypto";
import { createMcpHandler } from "mcp-handler";
import { z } from "zod";

import {
  addCategoryToIdea,
  addNoteToIdeaCategory,
  createIdeaWithCategories,
  deleteUserNote,
  getUserIdea,
  listUserIdeas,
  toggleUserNoteDone,
  updateUserIdea,
} from "../../../lib/ideas-service";

function isAuthorized(request: Request): boolean {
  const expected = process.env.MCP_BEARER_TOKEN;
  if (!expected) return false;

  const authHeader = request.headers.get("authorization") ?? "";
  const prefix = "Bearer ";
  if (!authHeader.startsWith(prefix)) return false;

  const provided = authHeader.slice(prefix.length);
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);

  return a.length === b.length && timingSafeEqual(a, b);
}

function okResult(data: unknown) {
  return {
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(data, null, 2),
      },
    ],
  };
}

function errorResult(error: unknown) {
  const message =
    error instanceof Error ? error.message : "Unexpected server error.";
  return {
    isError: true,
    content: [
      {
        type: "text" as const,
        text: message,
      },
    ],
  };
}

const mcpHandler = createMcpHandler(
  (server) => {
    server.registerTool(
      "list_ideas",
      {
        description:
          "List all ideas in IdeasManager with their status and category note counts. Optionally filter by status.",
        inputSchema: z.object({
          status: z
            .enum(["active", "paused", "blocked", "archived"])
            .optional()
            .describe("Optional status filter"),
        }),
      },
      async ({ status }) => {
        try {
          const ideas = await listUserIdeas(status);
          return okResult(ideas);
        } catch (error) {
          return errorResult(error);
        }
      }
    );

    server.registerTool(
      "get_idea",
      {
        description:
          "Get full details of a specific idea by ID, including all categories and notes.",
        inputSchema: z.object({
          ideaId: z.string().uuid().describe("UUID of the idea"),
        }),
      },
      async ({ ideaId }) => {
        try {
          const idea = await getUserIdea(ideaId);
          return okResult(idea);
        } catch (error) {
          return errorResult(error);
        }
      }
    );

    server.registerTool(
      "create_idea",
      {
        description:
          "Create a new idea in IdeasManager. Automatically sets up default categories (Social, Financial, Collaborations, Future Improvements) unless custom categories are provided.",
        inputSchema: z.object({
          title: z.string().min(1).describe("Title of the new idea"),
          summary: z
            .string()
            .optional()
            .describe("Optional overview or general state of the idea"),
          categories: z
            .array(z.string().min(1))
            .optional()
            .describe(
              "Optional list of category names (defaults to Social, Financial, Collaborations, Future Improvements)"
            ),
        }),
      },
      async ({ title, summary, categories }) => {
        try {
          const result = await createIdeaWithCategories({
            title,
            summary,
            categories,
          });
          return okResult(result);
        } catch (error) {
          return errorResult(error);
        }
      }
    );

    server.registerTool(
      "update_idea",
      {
        description:
          "Update an idea's title, summary, or status (active, paused, blocked, archived).",
        inputSchema: z.object({
          ideaId: z.string().uuid().describe("UUID of the idea"),
          title: z.string().min(1).optional(),
          summary: z.string().nullable().optional(),
          status: z
            .enum(["active", "paused", "blocked", "archived"])
            .optional(),
        }),
      },
      async ({ ideaId, title, summary, status }) => {
        try {
          const updated = await updateUserIdea({
            ideaId,
            title,
            summary,
            status,
          });
          return okResult(updated);
        } catch (error) {
          return errorResult(error);
        }
      }
    );

    server.registerTool(
      "add_category",
      {
        description: "Add a new custom category to an existing idea.",
        inputSchema: z.object({
          ideaId: z.string().uuid().describe("UUID of the idea"),
          name: z.string().min(1).describe("Name of the new category"),
        }),
      },
      async ({ ideaId, name }) => {
        try {
          const category = await addCategoryToIdea({ ideaId, name });
          return okResult(category);
        } catch (error) {
          return errorResult(error);
        }
      }
    );

    server.registerTool(
      "add_category_note",
      {
        description:
          "Add a sub-idea/note inside a specific category (e.g. Social, Financial, Collaborations, Future Improvements) of an existing idea.",
        inputSchema: z.object({
          ideaId: z.string().uuid().describe("UUID of the idea"),
          categoryName: z
            .string()
            .min(1)
            .describe("Category name (case-insensitive, e.g. 'Social')"),
          title: z
            .string()
            .optional()
            .describe("Optional short title for the sub-idea"),
          content: z.string().min(1).describe("Summary/text of the sub-idea"),
        }),
      },
      async ({ ideaId, categoryName, title, content }) => {
        try {
          const result = await addNoteToIdeaCategory({
            ideaId,
            categoryName,
            title,
            content,
          });
          return okResult(result);
        } catch (error) {
          return errorResult(error);
        }
      }
    );

    server.registerTool(
      "toggle_note_done",
      {
        description:
          "Mark a category note as implemented (isDone: true) or not implemented (isDone: false).",
        inputSchema: z.object({
          noteId: z.string().uuid().describe("UUID of the note"),
          isDone: z
            .boolean()
            .describe("Whether the sub-idea has been implemented"),
        }),
      },
      async ({ noteId, isDone }) => {
        try {
          const updated = await toggleUserNoteDone({ noteId, isDone });
          return okResult(updated);
        } catch (error) {
          return errorResult(error);
        }
      }
    );

    server.registerTool(
      "delete_note",
      {
        description: "Delete a specific note from a category by note ID.",
        inputSchema: z.object({
          noteId: z.string().uuid().describe("UUID of the note to delete"),
        }),
      },
      async ({ noteId }) => {
        try {
          const result = await deleteUserNote(noteId);
          return okResult(result);
        } catch (error) {
          return errorResult(error);
        }
      }
    );
  },
  {
    serverInfo: {
      name: "ideas-manager",
      version: "1.0.0",
    },
  }
);

async function handle(request: Request): Promise<Response> {
  if (!isAuthorized(request)) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "content-type": "application/json" },
    });
  }

  return mcpHandler(request);
}

export { handle as GET, handle as POST, handle as DELETE };
