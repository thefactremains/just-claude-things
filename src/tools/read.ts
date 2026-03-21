import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { runJXA } from "../utils.js";
import {
  getTodosScript,
  getTodoByIdScript,
  getProjectsScript,
  getAreasScript,
  getTagsScript,
} from "../applescript/queries.js";

export function registerReadTools(server: McpServer): void {
  // ── things3_get_todos ─────────────────────────────────────────────
  server.registerTool(
    "things3_get_todos",
    {
      title: "List Things 3 Todos",
      description:
        `List todos from Things 3 with optional filters and pagination.

Returns todos matching the specified criteria. Use "status" to filter by list (inbox, today, upcoming, anytime, someday, logbook). Combine with projectId, areaId, tag, or search filters to narrow results.

Args:
  - status: Filter by Things 3 list name
  - projectId: Filter by project ID (get IDs from things3_get_projects)
  - areaId: Filter by area ID (get IDs from things3_get_areas)
  - tag: Filter by tag name (get names from things3_get_tags)
  - search: Case-insensitive substring match against title and notes
  - limit: Max results to return (default 50, max 200)
  - offset: Number of results to skip for pagination (default 0)

Returns: { items: Todo[], total_available, offset, limit, has_more }`,
      inputSchema: z.object({
        status: z
          .enum(["inbox", "today", "upcoming", "anytime", "someday", "logbook"])
          .optional()
          .describe("Filter by Things 3 list"),
        projectId: z.string().optional().describe("Filter by project ID"),
        areaId: z.string().optional().describe("Filter by area ID"),
        tag: z.string().optional().describe("Filter by tag name"),
        search: z
          .string()
          .optional()
          .describe("Case-insensitive substring match against title and notes"),
        limit: z
          .number()
          .int()
          .min(1)
          .max(200)
          .default(50)
          .describe("Max results to return (default 50)"),
        offset: z
          .number()
          .int()
          .min(0)
          .default(0)
          .describe("Number of results to skip for pagination"),
      }).strict(),
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async (params) => {
      try {
        const script = getTodosScript(params);
        const raw = await runJXA(script);
        const result = JSON.parse(raw || '{"items":[],"total_available":0,"offset":0,"limit":50,"has_more":false}');
        return {
          content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        };
      } catch (error) {
        return {
          content: [{ type: "text", text: error instanceof Error ? error.message : String(error) }],
          isError: true,
        };
      }
    }
  );

  // ── things3_get_todo ──────────────────────────────────────────────
  server.registerTool(
    "things3_get_todo",
    {
      title: "Get Things 3 Todo",
      description:
        `Get a single todo by its ID from Things 3.

Returns full details including title, notes, checklist items, due date, tags, project, and area.

Args:
  - id: The unique Things 3 todo ID

Returns: Todo object with all fields`,
      inputSchema: z.object({
        id: z.string().min(1).describe("The unique ID of the todo in Things 3"),
      }).strict(),
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async (params) => {
      try {
        const script = getTodoByIdScript(params.id);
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

  // ── things3_get_projects ──────────────────────────────────────────
  server.registerTool(
    "things3_get_projects",
    {
      title: "List Things 3 Projects",
      description:
        `List all projects in Things 3 with pagination.

Returns projects with their status, area, tags, and dates. Use the returned project IDs to filter todos or assign new todos to a project.

Args:
  - limit: Max results to return (default 50, max 200)
  - offset: Number of results to skip for pagination (default 0)

Returns: { items: Project[], total_available, offset, limit, has_more }`,
      inputSchema: z.object({
        limit: z
          .number()
          .int()
          .min(1)
          .max(200)
          .default(50)
          .describe("Max results to return (default 50)"),
        offset: z
          .number()
          .int()
          .min(0)
          .default(0)
          .describe("Number of results to skip for pagination"),
      }).strict(),
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async (params) => {
      try {
        const script = getProjectsScript(params.limit, params.offset);
        const raw = await runJXA(script);
        const result = JSON.parse(raw || '{"items":[],"total_available":0,"offset":0,"limit":50,"has_more":false}');
        return {
          content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        };
      } catch (error) {
        return {
          content: [{ type: "text", text: error instanceof Error ? error.message : String(error) }],
          isError: true,
        };
      }
    }
  );

  // ── things3_get_areas ─────────────────────────────────────────────
  server.registerTool(
    "things3_get_areas",
    {
      title: "List Things 3 Areas",
      description:
        `List all areas of responsibility in Things 3.

Returns area IDs, names, and tags. Use area IDs to filter todos or assign projects to an area.

Returns: Array of { id, name, tags }`,
      inputSchema: z.object({}).strict(),
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async () => {
      try {
        const script = getAreasScript();
        const raw = await runJXA(script);
        return {
          content: [{ type: "text", text: JSON.stringify(JSON.parse(raw || "[]"), null, 2) }],
        };
      } catch (error) {
        return {
          content: [{ type: "text", text: error instanceof Error ? error.message : String(error) }],
          isError: true,
        };
      }
    }
  );

  // ── things3_get_tags ──────────────────────────────────────────────
  server.registerTool(
    "things3_get_tags",
    {
      title: "List Things 3 Tags",
      description:
        `List all tags defined in Things 3.

Returns tag IDs and names. Use tag names to filter todos or apply tags when creating/updating todos.

Returns: Array of { id, name }`,
      inputSchema: z.object({}).strict(),
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async () => {
      try {
        const script = getTagsScript();
        const raw = await runJXA(script);
        return {
          content: [{ type: "text", text: JSON.stringify(JSON.parse(raw || "[]"), null, 2) }],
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
