export interface Todo {
  id: string;
  name: string;
  status: "open" | "completed" | "canceled";
  notes: string;
  tags: string[];
  dueDate: string | null;
  activationDate: string | null;
  completionDate: string | null;
  project: string | null;
  projectId: string | null;
  area: string | null;
  areaId: string | null;
  checklistItems: ChecklistItem[];
}

export interface ChecklistItem {
  name: string;
  completed: boolean;
}

export interface Project {
  id: string;
  name: string;
  status: "open" | "completed" | "canceled";
  notes: string;
  tags: string[];
  area: string | null;
  areaId: string | null;
  dueDate: string | null;
  activationDate: string | null;
  completionDate: string | null;
}

export interface Area {
  id: string;
  name: string;
  tags: string[];
}

export interface Tag {
  id: string;
  name: string;
}

export type ListId =
  | "inbox"
  | "today"
  | "upcoming"
  | "anytime"
  | "someday"
  | "logbook"
  | "trash";
