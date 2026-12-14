export type TaskType = "informe" | "exposicion" | "ejercicios" | "proyecto";

export type TaskPriority = "alta" | "media" | "baja";

export type TaskStatus = "pendiente" | "en_progreso" | "entregada";

export interface Subtask {
  id: string;
  title: string;
  dueDate: string; // YYYY-MM-DD
  estimatedMinutes: number;
  completed: boolean;
  completedAt?: string;
  isFirstStep?: boolean;
  implementationCue?: string;
}

export interface WorkSession {
  id: string;
  startedAt: string; // ISO
  endedAt: string; // ISO
  durationMinutes: number;
  subtaskId?: string;
}

export interface PendingPlan {
  proposedAt: string; // ISO
  rationale: string;
  steps: Subtask[];
}

export interface AcademicTask {
  id: string;
  code: string;
  title: string;
  course: string;
  type: TaskType;
  priority: TaskPriority;
  deadline: string; // ISO datetime
  createdAt: string; // ISO datetime
  startedAt?: string; // ISO datetime (C4 - inicio real efectivo)
  deliveredAt?: string; // ISO datetime (C6 - entrega efectiva)
  status: TaskStatus;
  subtasks: Subtask[];
  pendingPlan?: PendingPlan;
  plansProposedCount: number;
  plansAcceptedCount: number;
  sessions: WorkSession[];
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  isError?: boolean;
}

export type AppTab = "inicio" | "tareas" | "agente" | "progreso";

export interface MinimizedTaskContext {
  code: string;
  title: string;
  course: string;
  type: TaskType;
  priority: TaskPriority;
  deadline: string;
  status: TaskStatus;
  started: boolean;
  confirmedSteps: number;
  completedSteps: number;
  nextStepTitle?: string;
}

export const TASK_TYPE_LABELS: Record<TaskType, string> = {
  informe: "Informe",
  exposicion: "Exposición",
  ejercicios: "Ejercicios",
  proyecto: "Proyecto",
};

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  alta: "Alta",
  media: "Media",
  baja: "Baja",
};
