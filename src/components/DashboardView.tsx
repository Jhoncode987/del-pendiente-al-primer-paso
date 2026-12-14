"use client";

import {
  ArrowRight,
  Bell,
  CalendarClock,
  CheckCircle2,
  Flame,
  Play,
  Sparkles,
  Target,
} from "lucide-react";
import { AcademicTask, AppTab, Subtask, TASK_TYPE_LABELS } from "@/types/academic";
import {
  formatDeadlineRelative,
  formatShortDateTime,
  getActiveReminders,
  getNextUrgentTask,
  OverallMetrics,
} from "@/lib/metrics";

interface DashboardViewProps {
  userName: string;
  tasks: AcademicTask[];
  metrics: OverallMetrics;
  onStartFocus: (task: AcademicTask, subtask?: Subtask) => void;
  onNavigateTab: (tab: AppTab) => void;
  onDecomposeTask: (taskId: string) => void;
  decomposingTaskId: string | null;
  onToggleSubtask: (taskId: string, subtaskId: string) => void;
  onNotifyPermission?: () => void;
  notificationsEnabled: boolean;
}

export default function DashboardView({
  userName,
  tasks,
  metrics,
  onStartFocus,
  onNavigateTab,
  onDecomposeTask,
  decomposingTaskId,
  onToggleSubtask,
  onNotifyPermission,
  notificationsEnabled,
}: DashboardViewProps) {
  const urgentTask = getNextUrgentTask(tasks);
  const reminders = getActiveReminders(tasks);
  const nextPendingStep = urgentTask?.subtasks.find((s) => !s.completed);
  const pendingApprovalCount = tasks.filter((t) => Boolean(t.pendingPlan)).length;
  const firstName = userName.trim().split(/\s+/)[0] || userName;

  return (
    <div className="space-y-4 pb-6">
      {/* Saludo personalizado al estudiante */}
      <div className="flex items-center justify-between px-0.5">
        <div>
          <p className="text-[11px] font-medium text-slate-500">Hola, {firstName}</p>
          <h2 className="text-base font-bold text-[#0f2942]">
            Convierte un pendiente en tu primer paso
          </h2>
        </div>
      </div>

      {/* Banner recordatorio RF4 */}
      {reminders.length > 0 && (
        <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/80 p-3.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <div className="mt-0.5 rounded-xl bg-emerald-600 p-1.5 text-white">
                <Bell className="h-3.5 w-3.5" />
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-800">
                  Recordatorio de inicio (RF4)
                </p>
                <p className="mt-0.5 text-xs font-medium text-slate-800">
                  {reminders[0].message}
                </p>
                <p className="text-[11px] text-slate-600">{reminders[0].taskTitle}</p>
              </div>
            </div>
            {onNotifyPermission && !notificationsEnabled && (
              <button
                type="button"
                onClick={onNotifyPermission}
                className="shrink-0 rounded-lg border border-emerald-300 bg-white px-2 py-1 text-[11px] font-medium text-emerald-800 hover:bg-emerald-50"
              >
                Activar avisos
              </button>
            )}
          </div>
        </div>
      )}

      {/* Aviso de plan IA esperando supervisión humana (RF3) */}
      {pendingApprovalCount > 0 && (
        <button
          type="button"
          onClick={() => onNavigateTab("tareas")}
          className="flex w-full items-center justify-between rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-left transition hover:bg-amber-100/70"
        >
          <div>
            <p className="text-xs font-semibold text-amber-900">
              {pendingApprovalCount === 1
                ? "1 propuesta de plan espera tu confirmación"
                : `${pendingApprovalCount} propuestas de plan esperan tu confirmación`}
            </p>
            <p className="text-[11px] text-amber-800/90">
              Revisa y edita fechas antes de activar el plan (RF3).
            </p>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-amber-700" />
        </button>
      )}

      {/* Próxima tarea urgente + botón rápido 5 min */}
      <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-[#0f2942] via-[#133454] to-[#0f2942] p-5 text-white shadow-md">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
            <CalendarClock className="h-3.5 w-3.5" />
            Próxima tarea urgente
          </span>
          {urgentTask && (
            <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">
              {formatDeadlineRelative(urgentTask.deadline)}
            </span>
          )}
        </div>

        {urgentTask ? (
          <>
            <h2 className="mt-3 text-lg font-bold leading-snug text-white">
              {urgentTask.title}
            </h2>
            <p className="mt-1 text-xs text-slate-300">
              {urgentTask.course} · {TASK_TYPE_LABELS[urgentTask.type]} · Entrega{" "}
              {formatShortDateTime(urgentTask.deadline)}
            </p>

            {nextPendingStep ? (
              <div className="mt-4 rounded-2xl border border-white/12 bg-white/8 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-emerald-300">
                    {nextPendingStep.isFirstStep ? "Primer paso (baja fricción)" : "Siguiente micropaso"}
                  </span>
                  <span className="text-[11px] font-medium text-slate-200">
                    ~{nextPendingStep.estimatedMinutes} min
                  </span>
                </div>
                <p className="mt-1 text-sm font-medium text-white leading-snug">
                  {nextPendingStep.title}
                </p>
                {nextPendingStep.implementationCue && (
                  <p className="mt-1 text-[11px] text-slate-300">
                    {nextPendingStep.implementationCue}
                  </p>
                )}
              </div>
            ) : (
              <div className="mt-4 rounded-2xl border border-white/12 bg-white/8 p-3 text-xs text-slate-200">
                Esta tarea aún no tiene micropasos confirmados. Puedes dividirla con el agente o iniciar un bloque de 5 min ahora.
              </div>
            )}

            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={() => onStartFocus(urgentTask, nextPendingStep)}
                className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 py-3 text-sm font-bold text-[#072219] shadow-sm transition hover:bg-emerald-400 active:scale-[0.99]"
              >
                <Play className="h-4 w-4 fill-current" />
                Iniciar primer paso (5 min)
              </button>

              {urgentTask.subtasks.length === 0 && (
                <button
                  type="button"
                  disabled={decomposingTaskId === urgentTask.id}
                  onClick={() => onDecomposeTask(urgentTask.id)}
                  className="flex items-center justify-center gap-1.5 rounded-2xl border border-white/20 bg-white/10 px-4 py-3 text-xs font-semibold text-white transition hover:bg-white/18 disabled:opacity-60"
                >
                  <Sparkles className="h-4 w-4 text-emerald-300" />
                  {decomposingTaskId === urgentTask.id ? "Generando..." : "Dividir con IA"}
                </button>
              )}
            </div>
          </>
        ) : (
          <div className="mt-4 rounded-2xl bg-white/10 p-4 text-center">
            <p className="text-sm font-semibold text-white">No tienes tareas activas pendientes</p>
            <p className="mt-1 text-xs text-slate-300">
              Registra una nueva entrega académica para planificar su primer paso anticipado.
            </p>
            <button
              type="button"
              onClick={() => onNavigateTab("tareas")}
              className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-[#072219]"
            >
              Ir a Mis Tareas
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </section>

      {/* Resumen de métricas rápidas */}
      <section className="grid grid-cols-3 gap-2.5">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-3 shadow-2xs">
          <div className="flex items-center gap-1.5 text-slate-500">
            <Target className="h-3.5 w-3.5 text-emerald-600" />
            <span className="text-[11px] font-medium">Adherencia</span>
          </div>
          <p className="mt-1.5 text-xl font-bold text-[#0f2942] tabular-nums">
            {metrics.adherencePct !== null ? `${metrics.adherencePct}%` : "—"}
          </p>
          <p className="text-[10px] text-slate-500">Meta tesis ≥ 60%</p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-3 shadow-2xs">
          <div className="flex items-center gap-1.5 text-slate-500">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#0f2942]" />
            <span className="text-[11px] font-medium">Micropasos</span>
          </div>
          <p className="mt-1.5 text-xl font-bold text-[#0f2942] tabular-nums">
            {metrics.completedSteps}
            <span className="text-xs font-medium text-slate-400">
              /{metrics.totalConfirmedSteps}
            </span>
          </p>
          <p className="text-[10px] text-slate-500">Completados</p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-3 shadow-2xs">
          <div className="flex items-center gap-1.5 text-slate-500">
            <Flame className="h-3.5 w-3.5 text-amber-500" />
            <span className="text-[11px] font-medium">Racha</span>
          </div>
          <p className="mt-1.5 text-xl font-bold text-[#0f2942] tabular-nums">
            {metrics.streakDays}
            <span className="ml-0.5 text-xs font-medium text-slate-500">d</span>
          </p>
          <p className="text-[10px] text-slate-500">Días activos</p>
        </div>
      </section>

      {/* Plan de hoy y próximos hitos */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-[#0f2942]">Hitos inmediatos</h3>
            <p className="text-[11px] text-slate-500">
              Pasos confirmados para avanzar antes de las últimas 24 h
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab("tareas")}
            className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
          >
            Ver todas
          </button>
        </div>

        {reminders.length === 0 ? (
          <p className="mt-3 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
            Estás al día con tus pasos inmediatos. Puedes revisar tus entregas o pedirle al agente que organice tu semana.
          </p>
        ) : (
          <ul className="mt-3 space-y-2.5">
            {reminders.slice(0, 4).map((rem) => {
              const parentTask = tasks.find((t) => t.id === rem.taskId);
              return (
                <li
                  key={rem.id}
                  className="flex items-start justify-between gap-2.5 rounded-xl border border-slate-100 bg-slate-50/80 p-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-[#0f2942]">
                      {rem.taskTitle}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600">{rem.message}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {rem.subtask && (
                      <button
                        type="button"
                        onClick={() => onToggleSubtask(rem.taskId, rem.subtask!.id)}
                        className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:border-emerald-300 hover:text-emerald-700"
                        title="Marcar paso como completado"
                      >
                        Hecho
                      </button>
                    )}
                    {parentTask && (
                      <button
                        type="button"
                        onClick={() => onStartFocus(parentTask, rem.subtask)}
                        className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                      >
                        5 min
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Acceso rápido al Agente IA */}
      <button
        type="button"
        onClick={() => onNavigateTab("agente")}
        className="flex w-full items-center justify-between rounded-2xl border border-slate-200/80 bg-white p-4 text-left shadow-2xs transition hover:border-emerald-300"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#0f2942] text-emerald-300">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-[#0f2942]">¿Bloqueado para empezar?</p>
            <p className="text-xs text-slate-500">
              Pídele al agente un primer paso de 5 min o planifica tu semana.
            </p>
          </div>
        </div>
        <ArrowRight className="h-4 w-4 text-slate-400" />
      </button>
    </div>
  );
}
