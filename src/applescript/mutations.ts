import { escapeJS } from "../utils.js";

export interface CreateTodoParams {
  title: string;
  notes?: string;
  when?: string;
  deadline?: string;
  tags?: string[];
  projectId?: string;
  heading?: string;
  checklistItems?: string[];
}

export interface CreateProjectParams {
  title: string;
  notes?: string;
  areaId?: string;
  tags?: string[];
  when?: string;
  deadline?: string;
}

export interface UpdateTodoParams {
  id: string;
  title?: string;
  notes?: string;
  when?: string;
  deadline?: string;
  addTags?: string[];
  completed?: boolean;
}

/**
 * Build a JXA date literal expression from a YYYY-MM-DD string or Things keyword.
 * Things 3 keywords ("today", "evening", "tomorrow", "someday") are set via
 * the activationDate property; actual dates need `new Date(...)`.
 */
function jxaDateExpr(dateStr: string): string | null {
  const keywords = ["today", "evening", "tomorrow", "someday", "anytime"];
  if (keywords.includes(dateStr.toLowerCase())) {
    return null; // handled separately via URL scheme or special logic
  }
  // Validate YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return `new Date("${escapeJS(dateStr)}T12:00:00")`;
  }
  return null;
}

/**
 * Create a new todo using pure JXA.
 * Uses Things 3's URL scheme for scheduling keywords (today/evening/tomorrow/someday)
 * because the JXA API doesn't directly support these, but uses pure JXA for
 * everything else to avoid the unreliable delay-and-guess pattern.
 */
export function createTodoScript(params: CreateTodoParams): string {
  const props: string[] = [];
  props.push(`name: "${escapeJS(params.title)}"`);

  if (params.notes) {
    props.push(`notes: "${escapeJS(params.notes)}"`);
  }

  if (params.deadline) {
    const expr = jxaDateExpr(params.deadline);
    if (expr) props.push(`dueDate: ${expr}`);
  }

  // Build the script
  const lines: string[] = [
    `var app = Application("Things3");`,
    `var todo = app.ToDo(${props.length > 0 ? `{${props.join(", ")}}` : "{}"});`,
  ];

  // Assign to project if specified
  if (params.projectId) {
    lines.push(`var proj = app.projects.byId("${escapeJS(params.projectId)}");`);
    lines.push(`proj.toDos.push(todo);`);
  } else {
    lines.push(`app.toDos.push(todo);`);
  }

  // Add tags
  if (params.tags && params.tags.length > 0) {
    for (const tag of params.tags) {
      lines.push(`try { todo.tags.push(app.tags.byName("${escapeJS(tag)}")); } catch(e) {}`);
    }
  }

  // Add checklist items
  if (params.checklistItems && params.checklistItems.length > 0) {
    for (const item of params.checklistItems) {
      lines.push(`todo.checklistItems.push(app.ChecklistItem({name: "${escapeJS(item)}"}));`);
    }
  }

  // Handle scheduling keywords via URL scheme (JXA API doesn't support these directly)
  if (params.when) {
    const keywords = ["today", "evening", "tomorrow", "someday", "anytime"];
    if (keywords.includes(params.when.toLowerCase())) {
      lines.push(`app.includeStandardAdditions = true;`);
      lines.push(`app.openLocation("things:///update?id=" + todo.id() + "&when=${encodeURIComponent(params.when)}");`);
      lines.push(`delay(0.3);`);
    } else {
      const expr = jxaDateExpr(params.when);
      if (expr) {
        lines.push(`todo.activationDate = ${expr};`);
      }
    }
  }

  // Move under a heading within the project
  if (params.heading && params.projectId) {
    lines.push(`app.includeStandardAdditions = true;`);
    lines.push(`app.openLocation("things:///update?id=" + todo.id() + "&heading=${encodeURIComponent(params.heading)}");`);
    lines.push(`delay(0.3);`);
  }

  lines.push(`JSON.stringify({ id: todo.id(), name: todo.name() });`);

  return lines.join("\n");
}

/**
 * Create a new project using pure JXA.
 */
export function createProjectScript(params: CreateProjectParams): string {
  const props: string[] = [];
  props.push(`name: "${escapeJS(params.title)}"`);

  if (params.notes) {
    props.push(`notes: "${escapeJS(params.notes)}"`);
  }

  if (params.deadline) {
    const expr = jxaDateExpr(params.deadline);
    if (expr) props.push(`dueDate: ${expr}`);
  }

  const lines: string[] = [
    `var app = Application("Things3");`,
    `var proj = app.Project({${props.join(", ")}});`,
  ];

  if (params.areaId) {
    lines.push(`var area = app.areas.byId("${escapeJS(params.areaId)}");`);
    lines.push(`area.projects.push(proj);`);
  } else {
    lines.push(`app.projects.push(proj);`);
  }

  // Add tags
  if (params.tags && params.tags.length > 0) {
    for (const tag of params.tags) {
      lines.push(`try { proj.tags.push(app.tags.byName("${escapeJS(tag)}")); } catch(e) {}`);
    }
  }

  // Handle scheduling keywords
  if (params.when) {
    const keywords = ["today", "evening", "tomorrow", "someday", "anytime"];
    if (keywords.includes(params.when.toLowerCase())) {
      lines.push(`app.includeStandardAdditions = true;`);
      lines.push(`app.openLocation("things:///update-project?id=" + proj.id() + "&when=${encodeURIComponent(params.when)}");`);
      lines.push(`delay(0.3);`);
    } else {
      const expr = jxaDateExpr(params.when);
      if (expr) {
        lines.push(`proj.activationDate = ${expr};`);
      }
    }
  }

  lines.push(`JSON.stringify({ id: proj.id(), name: proj.name() });`);

  return lines.join("\n");
}

/**
 * Update an existing todo using the Things URL scheme.
 * The URL scheme's /update endpoint is the most reliable way to patch properties.
 */
export function updateTodoScript(params: UpdateTodoParams): string {
  const urlParts: string[] = [`id=${encodeURIComponent(params.id)}`];

  if (params.title) urlParts.push(`title=${encodeURIComponent(params.title)}`);
  if (params.notes !== undefined) urlParts.push(`notes=${encodeURIComponent(params.notes)}`);
  if (params.when) urlParts.push(`when=${encodeURIComponent(params.when)}`);
  if (params.deadline) urlParts.push(`deadline=${encodeURIComponent(params.deadline)}`);
  if (params.addTags && params.addTags.length > 0) {
    urlParts.push(`add-tags=${encodeURIComponent(params.addTags.join(","))}`);
  }
  if (params.completed !== undefined) {
    urlParts.push(`completed=${params.completed}`);
  }

  const url = `things:///update?${urlParts.join("&")}`;

  return `
var app = Application("Things3");
// Verify the todo exists before attempting update
var todo = app.toDos.byId("${escapeJS(params.id)}");
var originalName = todo.name();
app.includeStandardAdditions = true;
app.openLocation("${escapeJS(url)}");
delay(0.3);
JSON.stringify({ success: true, id: "${escapeJS(params.id)}", name: originalName });
`;
}

/**
 * Mark a todo as complete using pure JXA.
 */
export function completeTodoScript(id: string): string {
  return `
var app = Application("Things3");
var todo = app.toDos.byId("${escapeJS(id)}");
var name = todo.name();
todo.status = "completed";
JSON.stringify({ success: true, id: "${escapeJS(id)}", name: name });
`;
}

/**
 * Move a todo to Trash using pure JXA.
 */
export function deleteTodoScript(id: string): string {
  return `
var app = Application("Things3");
var todo = app.toDos.byId("${escapeJS(id)}");
var name = todo.name();
app.delete(todo);
JSON.stringify({ success: true, id: "${escapeJS(id)}", name: name });
`;
}
