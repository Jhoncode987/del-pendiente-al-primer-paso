import { AcademicTask, Subtask } from "@/types/academic";

export interface ReminderItem {
  id: string;
  taskId: string;
  taskTitle: string;
  course: string;
  message: string;
  urgency: "hoy" | "urgente" | "proximo";
  subtask?: Subtask;
}

export interface OverallMetrics {
  totalTasks: number;
  activeTasks: number;
  deliveredTasks: number;
  adherencePct: number | null; // pasos_completados / pasos_aceptados * 100 (meta >= 60%)
  completedSteps: number;
  totalConfirmedSteps: number;
  medianAnticipationHours: number | null; // mediana de (deadline - startedAt) en horas
  startedTasksCount: number;
  startedEarlyCount: number; // iniciadas con >= 24h de anticipacion
  last24hEffortPct: number | null; // minutos en ultimas 24h / minutos totales * 100
  totalFocusMinutes: number;
  punctualityPct: number | null; // entregas puntuales / entregadas * 100
  onTimeDeliveredCount: number;
  plansProposedTotal: number;
  plansAcceptedTotal: number;
  planAcceptancePct: number | null;
  streakDays: number;
}

const MS_PER_HOUR = 1000 * 60 * 60;
const MS_PER_DAY = MS_PER_HOUR * 24;

export function toLocalDateString(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getHoursUntilDeadline(deadlineISO: string, nowMs: number = Date.now()): number {
  return (new Date(deadlineISO).getTime() - nowMs) / MS_PER_HOUR;
}

export function getTaskAnticipationHours(task: AcademicTask): number | null {
  if (!task.startedAt) return null;
  const diffHours = (new Date(task.deadline).getTime() - new Date(task.startedAt).getTime()) / MS_PER_HOUR;
  return Math.max(0, Math.round(diffHours * 10) / 10);
}

export function getTaskTotalMinutes(task: AcademicTask): number {
  return task.sessions.reduce((acc, s) => acc + Math.max(0, s.durationMinutes), 0);
}

export function getTaskLast24hMinutes(task: AcademicTask): number {
  const deadlineMs = new Date(task.deadline).getTime();
  const cutoffMs = deadlineMs - MS_PER_DAY;
  return task.sessions.reduce((acc, s) => {
    const sessionMs = new Date(s.startedAt).getTime();
    if (sessionMs >= cutoffMs) {
      return acc + Math.max(0, s.durationMinutes);
    }
    return acc;
  }, 0);
}

export function getTaskLast24hEffortPct(task: AcademicTask): number | null {
  const total = getTaskTotalMinutes(task);
  if (total === 0) return null;
  const last24 = getTaskLast24hMinutes(task);
  return Math.round((last24 / total) * 100);
}

export function getTaskAdherencePct(task: AcademicTask): number | null {
  if (task.subtasks.length === 0) return null;
  const done = task.subtasks.filter((s) => s.completed).length;
  return Math.round((done / task.subtasks.length) * 100);
}

export function isTaskOnTime(task: AcademicTask): boolean | null {
  if (!task.deliveredAt) return null;
  return new Date(task.deliveredAt).getTime() <= new Date(task.deadline).getTime();
}

export function computeMedian(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return Math.round(((sorted[mid - 1] + sorted[mid]) / 2) * 10) / 10;
  }
  return Math.round(sorted[mid] * 10) / 10;
}

export function computeStreakDays(tasks: AcademicTask[]): number {
  const activeDates = new Set<string>();
  for (const task of tasks) {
    for (const session of task.sessions) {
      activeDates.add(toLocalDateString(new Date(session.startedAt)));
    }
    for (const step of task.subtasks) {
      if (step.completed && step.completedAt) {
        activeDates.add(toLocalDateString(new Date(step.completedAt)));
      }
    }
  }

  if (activeDates.size === 0) return 0;

  let streak = 0;
  const cursor = new Date();
  const todayStr = toLocalDateString(cursor);

  // Si hoy aún no hay actividad, verificamos si la racha viene viva desde ayer
  if (!activeDates.has(todayStr)) {
    cursor.setDate(cursor.getDate() - 1);
  }

  while (activeDates.has(toLocalDateString(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}

export function computeOverallMetrics(tasks: AcademicTask[]): OverallMetrics {
  const activeTasks = tasks.filter((t) => t.status !== "entregada").length;
  const deliveredList = tasks.filter((t) => t.status === "entregada");

  const totalConfirmedSteps = tasks.reduce((acc, t) => acc + t.subtasks.length, 0);
  const completedSteps = tasks.reduce(
    (acc, t) => acc + t.subtasks.filter((s) => s.completed).length,
    0
  );
  const adherencePct =
    totalConfirmedSteps > 0 ? Math.round((completedSteps / totalConfirmedSteps) * 100) : null;

  const anticipations = tasks
    .map(getTaskAnticipationHours)
    .filter((v): v is number => v !== null);
  const medianAnticipationHours = computeMedian(anticipations);
  const startedEarlyCount = anticipations.filter((h) => h >= 24).length;

  const totalFocusMinutes = tasks.reduce((acc, t) => acc + getTaskTotalMinutes(t), 0);
  const totalLast24Minutes = tasks.reduce((acc, t) => acc + getTaskLast24hMinutes(t), 0);
  const last24hEffortPct =
    totalFocusMinutes > 0 ? Math.round((totalLast24Minutes / totalFocusMinutes) * 100) : null;

  const onTimeDeliveredCount = deliveredList.filter((t) => isTaskOnTime(t) === true).length;
  const punctualityPct =
    deliveredList.length > 0
      ? Math.round((onTimeDeliveredCount / deliveredList.length) * 100)
      : null;

  const plansProposedTotal = tasks.reduce((acc, t) => acc + t.plansProposedCount, 0);
  const plansAcceptedTotal = tasks.reduce((acc, t) => acc + t.plansAcceptedCount, 0);
  const planAcceptancePct =
    plansProposedTotal > 0 ? Math.round((plansAcceptedTotal / plansProposedTotal) * 100) : null;

  return {
    totalTasks: tasks.length,
    activeTasks,
    deliveredTasks: deliveredList.length,
    adherencePct,
    completedSteps,
    totalConfirmedSteps,
    medianAnticipationHours,
    startedTasksCount: anticipations.length,
    startedEarlyCount,
    last24hEffortPct,
    totalFocusMinutes,
    punctualityPct,
    onTimeDeliveredCount,
    plansProposedTotal,
    plansAcceptedTotal,
    planAcceptancePct,
    streakDays: computeStreakDays(tasks),
  };
}

export function getNextUrgentTask(tasks: AcademicTask[]): AcademicTask | null {
  const active = tasks.filter((t) => t.status !== "entregada");
  if (active.length === 0) return null;

  return [...active].sort((a, b) => {
    const timeA = new Date(a.deadline).getTime();
    const timeB = new Date(b.deadline).getTime();
    if (timeA !== timeB) return timeA - timeB;
    const priorityOrder = { alta: 0, media: 1, baja: 2 };
    return priorityOrder[a.priority] - priorityOrder[b.priority];
  })[0];
}

export function getActiveReminders(tasks: AcademicTask[]): ReminderItem[] {
  const todayStr = toLocalDateString(new Date());
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = toLocalDateString(tomorrow);

  const items: ReminderItem[] = [];

  for (const task of tasks) {
    if (task.status === "entregada") continue;

    const pendingSteps = task.subtasks.filter((s) => !s.completed);
    const todayStep = pendingSteps.find((s) => s.dueDate <= todayStr);

    if (todayStep) {
      items.push({
        id: `rem-${task.id}-${todayStep.id}`,
        taskId: task.id,
        taskTitle: task.title,
        course: task.course,
        message: todayStep.isFirstStep
          ? `Primer paso programado para hoy (${todayStep.estimatedMinutes} min)`
          : `Paso programado para hoy: ${todayStep.title}`,
        urgency: "hoy",
        subtask: todayStep,
      });
      continue;
    }

    const hoursLeft = getHoursUntilDeadline(task.deadline);
    if (!task.startedAt && hoursLeft <= 72) {
      items.push({
        id: `rem-start-${task.id}`,
        taskId: task.id,
        taskTitle: task.title,
        course: task.course,
        message:
          hoursLeft <= 24
            ? "Aún sin iniciar y vence en menos de 24 h. Haz un bloque de 5 min."
            : `Sin iniciar · faltan ${Math.max(1, Math.round(hoursLeft))} h para la entrega.`,
        urgency: hoursLeft <= 24 ? "urgente" : "hoy",
      });
      continue;
    }

    const tomorrowStep = pendingSteps.find((s) => s.dueDate === tomorrowStr);
    if (tomorrowStep) {
      items.push({
        id: `rem-tmrw-${task.id}-${tomorrowStep.id}`,
        taskId: task.id,
        taskTitle: task.title,
        course: task.course,
        message: `Hito de mañana: ${tomorrowStep.title}`,
        urgency: "proximo",
        subtask: tomorrowStep,
      });
    }
  }

  const order = { urgente: 0, hoy: 1, proximo: 2 };
  return items.sort((a, b) => order[a.urgency] - order[b.urgency]);
}

export function formatDeadlineRelative(deadlineISO: string): string {
  const hours = getHoursUntilDeadline(deadlineISO);
  if (hours < 0) {
    const overdueH = Math.abs(Math.round(hours));
    return overdueH < 24 ? `Venció hace ${overdueH} h` : `Venció hace ${Math.round(overdueH / 24)} d`;
  }
  if (hours < 1) {
    return "Vence en menos de 1 h";
  }
  if (hours < 24) {
    return `Faltan ${Math.round(hours)} h`;
  }
  const days = Math.floor(hours / 24);
  const remHours = Math.round(hours % 24);
  return remHours > 0 ? `Faltan ${days} d ${remHours} h` : `Faltan ${days} d`;
}

export function formatShortDate(isoOrDate: string): string {
  const date = isoOrDate.length === 10 ? new Date(`${isoOrDate}T12:00:00`) : new Date(isoOrDate);
  return date.toLocaleDateString("es-PE", {
    day: "2-digit",
    month: "short",
  });
}

export function formatShortDateTime(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleString("es-PE", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}
