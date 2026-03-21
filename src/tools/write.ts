import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { runJXA } from "../utils.js";
import {
  createTodoScript,
  createProjectScript,
  updateTodoScript,
  completeTodoScript,
  deleteTodoScript,
} from "../applescript/mutations.js";

export function registerWriteTools(server: McpServer): void {
  // ── things3_create_todo ───────────────────────────────────────────
  server.registerTool(
    "things3_create_todo",
    {
      title: "Create Things 3 Todo",
      description:
        `Create a new todo in Things 3.

Supports title, notes, scheduling, deadline, tags, project assignment, heading placement, and checklist items.

Args:
  - title: Title of the todo (required)
  - notes: Markdown notes/description
  - when: Schedule — "today", "evening", "tomorrow", "someday", or a date (YYYY-MM-DD)
  - deadline: Deadline date in YYYY-MM-DD format
  - tags: Array of tag names to apply (tags must already exist in Things 3)
  - projectId: ID of the project to add this todo to (get IDs from things3_get_projects)
  - heading: Heading within the project to place this todo under (requires projectId)
  - checklistItems: Array of checklist item strings

Returns: { id, name } of the created todo`,
      inputSchema: z.object({
        title: z.string().min(1).describe("Title of the todo"),
        notes: z.string().optional().describe("Notes/description for the todo"),
        when: z
          .string()
          .optional()
          .describe('Schedule: "today", "evening", "tomorrow", "someday", or YYYY-MM-DD'),
        deadline: z.string().optional().describe("Deadline date in YYYY-MM-DD format"),
        tags: z.array(z.string()).optional().describe("Tag names to apply"),
        projectId: z.string().optional().describe("ID of the project to add this todo to"),
        heading: z
          .string()
          .optional()
          .describe("Heading within the project to place this todo under"),
        checklistItems: z
          .array(z.string())
          .optional()
          .describe("Checklist items to add to the todo"),
      }).strict(),
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: false,
      },
    },
    async (params) => {
      try {
        const script = createTodoScript(params);
        const raw = await runJXA(script);
        return {
          content: [{ type: "text", text: JSON.stringify(JSON.parse(raw), null, 2) }],
        };
      } catch (error) {
        return {
          content: [{ type: "text", text: error instanceof Error ? error.message : String(error) }],
          isError: true,
        };
      }
    }
  );

  // ── things3_create_project ────────────────────────────────────────
  server.registerTool(
    "things3_create_project",
    {
      title: "Create Things 3 Project",
      description:
        `Create a new project in Things 3.

Args:
  - title: Title of the project (required)
  - notes: Markdown notes/description
  - areaId: ID of the area to assign this project to (get IDs from things3_get_areas)
  - tags: Array of tag names to apply (tags must already exist in Things 3)
  - when: Schedule — "today", "evening", "tomorrow", "someday", or YYYY-MM-DD
  - deadline: Deadline date in YYYY-MM-DD format

Returns: { id, name } of the created project`,
      inputSchema: z.object({
        title: z.string().min(1).describe("Title of the project"),
        notes: z.string().optional().describe("Notes/description for the project"),
        areaId: z.string().optional().describe("ID of the area to assign this project to"),
        tags: z.array(z.string()).optional().describe("Tag names to apply"),
        when: z
          .string()
          .optional()
          .describe('Schedule: "today", "evening", "tomorrow", "someday", or YYYY-MM-DD'),
        deadline: z.string().optional().describe("Deadline date in YYYY-MM-DD format"),
      }).strict(),
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: false,
      },
    },
    async (params) => {
      try {
        const script = createProjectScript(params);
        const raw = await runJXA(script);
        return {
          content: [{ type: "text", text: JSON.stringify(JSON.parse(raw), null, 2) }],
        };
      } catch (error) {
        return {
          content: [{ type: "text", text: error instanceof Error ? error.message : String(error) }],
          isError: true,
        };
      }
    }
  );

  // ── things3_update_todo ───────────────────────────────────────────
  server.registerTool(
    "things3_update_todo",
    {
      title: "Update Things 3 Todo",
      description:
        `Update an existing todo in Things 3 by ID.

Only provided fields are updated; omitted fields are left unchanged. Note: tags specified in addTags are added to existing tags, not replaced.

Args:
  - id: The unique ID of the todo to update (required)
  - title: New title
  - notes: New notes (replaces existing notes via URL scheme — append manually if needed)
  - when: Reschedule — "today", "evening", "tomorrow", "someday", or YYYY-MM-DD
  - deadline: New deadline in YYYY-MM-DD format
  - addTags: Tag names to add to the todo
  - completed: Set to true to mark complete, false to mark incomplete

Returns: { success, id, name }`,
      inputSchema: z.object({
        id: z.string().min(1).describe("The unique ID of the todo to update"),
        title: z.string().optional().describe("New title"),
        notes: z.string().optional().describe("New notes (replaces existing)"),
        when: z
          .string()
          .optional()
          .describe('Reschedule: "today", "evening", "tomorrow", "someday", or YYYY-MM-DD'),
        deadline: z.string().optional().describe("New deadline in YYYY-MM-DD format"),
        addTags: z.array(z.string()).optional().describe("Tag names to add to the todo"),
        completed: z.boolean().optional().describe("Set true to complete, false to uncomplete"),
      }).strict(),
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async (params) => {
      try {
        const script = updateTodoScript(params);
        const raw = await runJXA(script);
        return {
          content: [{ type: "text", text: JSON.stringify(JSON.parse(raw), null, 2) }],
        };
      } catch (error) {
        return {
          content: [{ type: "text", text: error instanceof Error ? error.message : String(error) }],
          isError: true,
        };
      }
    }
  );

  // ── things3_complete_todo ─────────────────────────────────────────
  server.registerTool(
    "things3_complete_todo",
    {
      title: "Complete Things 3 Todo",
      description:
        `Mark a todo as complete in Things 3.

Args:
  - id: The unique ID of the todo to complete (required)

Returns: { success, id, name }`,
      inputSchema: z.object({
        id: z.string().min(1).describe("The unique ID of the todo to complete"),
      }).strict(),
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async (params) => {
      try {
        const script = completeTodoScript(params.id);
        const raw = await runJXA(script);
        return {
          content: [{ type: "text", text: JSON.stringify(JSON.parse(raw), null, 2) }],
        };
      } catch (error) {
        return {
          content: [{ type: "text", text: error instanceof Error ? error.message : String(error) }],
          isError: true,
        };
      }
    }
  );

  // ── things3_delete_todo ───────────────────────────────────────────
  server.registerTool(
    "things3_delete_todo",
    {
      title: "Delete Things 3 Todo",
      description:
        `Move a todo to the Trash in Things 3.

This does NOT permanently delete it — the todo can be recovered from Trash inside Things 3.

Args:
  - id: The unique ID of the todo to trash (required)

Returns: { success, id, name }`,
      inputSchema: z.object({
        id: z.string().min(1).describe("The unique ID of the todo to delete"),
      }).strict(),
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: false,
        openWorldHint: false,
      },
    },
    async (params) => {
      try {
        const script = deleteTodoScript(params.id);
        const raw = await runJXA(script);
        return {
          content: [{ type: "text", text: JSON.stringify(JSON.parse(raw), null, 2) }],
        };
      } catch (error) {
        return {
          content: [{ type: "text", text: error instanceof Error ? error.message : String(error) }],
          isError: true,
        };
      }
    }
  );
}
