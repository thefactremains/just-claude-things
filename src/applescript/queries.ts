import { escapeJS } from "../utils.js";

// JXA helper: serialize a todo object to JSON
const TODO_SERIALIZER = `
function serializeTodo(t) {
  var checklist = [];
  try {
    var items = t.checklistItems();
    for (var i = 0; i < items.length; i++) {
      checklist.push({ name: items[i].name(), completed: items[i].status() === "completed" });
    }
  } catch(e) {}
  var tags = [];
  var tagList = t.tags();
  for (var i = 0; i < tagList.length; i++) {
    tags.push(tagList[i].name());
  }
  var proj = t.project();
  var ar = t.area();
  return {
    id: t.id(),
    name: t.name(),
    status: t.status(),
    notes: t.notes(),
    tags: tags,
    dueDate: t.dueDate() ? t.dueDate().toISOString().split("T")[0] : null,
    activationDate: t.activationDate() ? t.activationDate().toISOString().split("T")[0] : null,
    completionDate: t.completionDate() ? t.completionDate().toISOString().split("T")[0] : null,
    project: proj ? proj.name() : null,
    projectId: proj ? proj.id() : null,
    area: ar ? ar.name() : null,
    areaId: ar ? ar.id() : null,
    checklistItems: checklist
  };
}
`;

const PROJECT_SERIALIZER = `
function serializeProject(p) {
  var tags = [];
  var tagList = p.tags();
  for (var i = 0; i < tagList.length; i++) {
    tags.push(tagList[i].name());
  }
  var ar = p.area();
  return {
    id: p.id(),
    name: p.name(),
    status: p.status(),
    notes: p.notes(),
    tags: tags,
    area: ar ? ar.name() : null,
    areaId: ar ? ar.id() : null,
    dueDate: p.dueDate() ? p.dueDate().toISOString().split("T")[0] : null,
    activationDate: p.activationDate() ? p.activationDate().toISOString().split("T")[0] : null,
    completionDate: p.completionDate() ? p.completionDate().toISOString().split("T")[0] : null
  };
}
`;

// Use stable list IDs instead of localized names so this works in any language.
const LIST_MAP: Record<string, string> = {
  inbox: "TMInboxListSource",
  today: "TMTodayListSource",
  upcoming: "TMCalendarListSource",
  anytime: "TMNextListSource",
  someday: "TMSomedayListSource",
  logbook: "TMLogbookListSource",
  trash: "TMTrashListSource",
};

export interface GetTodosFilters {
  status?: string;
  projectId?: string;
  areaId?: string;
  tag?: string;
  search?: string;
  limit?: number;
  offset?: number;
}

export function getTodosScript(filters: GetTodosFilters): string {
  let source: string;

  if (filters.status && LIST_MAP[filters.status]) {
    source = `app.lists.whose({id: "${LIST_MAP[filters.status]}"})[0].toDos()`;
  } else {
    source = `app.toDos()`;
  }

  const filterConditions: string[] = [];

  if (filters.projectId) {
    filterConditions.push(
      `(function() { var p = todos[i].project(); return p && p.id() === "${escapeJS(filters.projectId)}"; })()`
    );
  }

  if (filters.areaId) {
    filterConditions.push(
      `(function() { var a = todos[i].area(); return a && a.id() === "${escapeJS(filters.areaId)}"; })()`
    );
  }

  if (filters.tag) {
    filterConditions.push(
      `(function() { var tags = todos[i].tags(); for (var j = 0; j < tags.length; j++) { if (tags[j].name() === "${escapeJS(filters.tag)}") return true; } return false; })()`
    );
  }

  if (filters.search) {
    const searchLower = escapeJS(filters.search.toLowerCase());
    filterConditions.push(
      `(todos[i].name().toLowerCase().indexOf("${searchLower}") !== -1 || todos[i].notes().toLowerCase().indexOf("${searchLower}") !== -1)`
    );
  }

  const hasFilters = filterConditions.length > 0;
  const filterBlock = hasFilters
    ? `if (!(${filterConditions.join(" && ")})) continue;`
    : "";

  const offset = filters.offset ?? 0;
  const limit = filters.limit ?? 50;

  // When there are no filters, jump directly to the offset index instead of
  // iterating and skipping one-by-one. This makes large offsets O(limit)
  // instead of O(offset + limit) — critical for the logbook (~12K items).
  if (!hasFilters) {
    return `
${TODO_SERIALIZER}
var app = Application("Things3");
var todos = ${source};
var len = todos.length;
var results = [];
var end = Math.min(len, ${offset} + ${limit});
for (var i = ${offset}; i < end; i++) {
  results.push(serializeTodo(todos[i]));
}
JSON.stringify({ items: results, total_available: len, offset: ${offset}, limit: ${limit}, has_more: end < len });
`;
  }

  return `
${TODO_SERIALIZER}
var app = Application("Things3");
var todos = ${source};
var len = todos.length;
var results = [];
var skipped = 0;
var added = 0;
for (var i = 0; i < len; i++) {
  ${filterBlock}
  if (skipped < ${offset}) { skipped++; continue; }
  if (added >= ${limit}) break;
  results.push(serializeTodo(todos[i]));
  added++;
}
JSON.stringify({ items: results, total_available: len, offset: ${offset}, limit: ${limit}, has_more: (skipped + added) < len });
`;
}

export function getTodoByIdScript(id: string): string {
  return `
${TODO_SERIALIZER}
var app = Application("Things3");
var todo = app.toDos.byId("${escapeJS(id)}");
JSON.stringify(serializeTodo(todo));
`;
}

export function getProjectsScript(limit: number = 50, offset: number = 0): string {
  return `
${PROJECT_SERIALIZER}
var app = Application("Things3");
var projects = app.projects();
var results = [];
var end = Math.min(projects.length, ${offset} + ${limit});
for (var i = ${offset}; i < end; i++) {
  results.push(serializeProject(projects[i]));
}
JSON.stringify({ items: results, total_available: projects.length, offset: ${offset}, limit: ${limit}, has_more: end < projects.length });
`;
}

export function getAreasScript(): string {
  return `
var app = Application("Things3");
var areas = app.areas();
var results = [];
for (var i = 0; i < areas.length; i++) {
  var tags = [];
  var tagList = areas[i].tags();
  for (var j = 0; j < tagList.length; j++) {
    tags.push(tagList[j].name());
  }
  results.push({
    id: areas[i].id(),
    name: areas[i].name(),
    tags: tags
  });
}
JSON.stringify(results);
`;
}

export function getTagsScript(): string {
  return `
var app = Application("Things3");
var tags = app.tags();
var results = [];
for (var i = 0; i < tags.length; i++) {
  results.push({
    id: tags[i].id(),
    name: tags[i].name()
  });
}
JSON.stringify(results);
`;
}
