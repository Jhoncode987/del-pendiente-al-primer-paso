"use client";

import { useState } from "react";
import {
  AlertCircle,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Edit3,
  Loader2,
  Play,
  Plus,
  ShieldAlert,
  Sparkles,
  Trash2,
  Undo2,
} from "lucide-react";
import {
  AcademicTask,
  PRIORITY_LABELS,
  Subtask,
  TASK_TYPE_LABELS,
} from "@/types/academic";
import {
  formatDeadlineRelative,
  formatShortDate,
  formatShortDateTime,
  getTaskAdherencePct,
  getTaskAnticipationHours,
  getTaskTotalMinutes,
  toLocalDateString,
} from "@/lib/metrics";

interface TasksViewProps {
  tasks: AcademicTask[];
  decomposingTaskId: string | null;
  decomposeError: { taskId: string; message: string } | null;
  onOpenNewTask: () => void;
  onEditTask: (task: AcademicTask) => void;
  onDeleteTask: (taskId: string) => void;
  onDecomposeTask: (taskId: string) => void;
  onConfirmPendingPlan: (taskId: string, editedSteps: Subtask[]) => void;
  onDiscardPendingPlan: (taskId: string) => void;
  onToggleSubtask: (taskId: string, subtaskId: string) => void;
  onAddManualSubtask: (taskId: string, title: string, dueDate: string, minutes: number) => void;
  onDeleteSubtask: (taskId: string, subtaskId: string) => void;
  onStartFocus: (task: AcademicTask, subtask?: Subtask) => void;
  onLogQuickSession: (taskId: string, minutes: number) => void;
  onToggleDelivered: (taskId: string) => void;
}

type FilterMode = "activas" | "todas" | "entregadas";

export default function TasksView({
  tasks,
  decomposingTaskId,
  decomposeError,
  onOpenNewTask,
  onEditTask,
  onDeleteTask,
  onDecomposeTask,
  onConfirmPendingPlan,
  onDiscardPendingPlan,
  onToggleSubtask,
  onAddManualSubtask,
  onDeleteSubtask,
  onStartFocus,
  onLogQuickSession,
  onToggleDelivered,
}: TasksViewProps) {
  const [filter, setFilter] = useState<FilterMode>("activas");
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [draftPlans, setDraftPlans] = useState<Record<string, Subtask[]>>({});
  const [manualStepDraft, setManualStepDraft] = useState<Record<string, string>>({});

  const filteredTasks = tasks
    .filter((t) => {
      if (filter === "activas") return t.status !== "entregada";
      if (filter === "entregadas") return t.status === "entregada";
      return true;
    })
    .sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime());

  const isExpanded = (task: AcademicTask) => {
    if (expandedIds[task.id] !== undefined) return expandedIds[task.id];
    return Boolean(task.pendingPlan);
  };

  const toggleExpanded = (taskId: string, current: boolean) => {
    setExpandedIds((prev) => ({ ...prev, [taskId]: !current }));
  };

  const getDraftSteps = (task: AcademicTask): Subtask[] => {
    if (!task.pendingPlan) return [];
    return draftPlans[task.id] ?? task.pendingPlan.steps;
  };

  const updateDraftStep = (
    task: AcademicTask,
    stepId: string,
    patch: Partial<Subtask>
  ) => {
    const current = getDraftSteps(task);
    setDraftPlans((prev) => ({
      ...prev,
      [task.id]: current.map((s) => (s.id === stepId ? { ...s, ...patch } : s)),
    }));
  };

  const removeDraftStep = (task: AcademicTask, stepId: string) => {
    const current = getDraftSteps(task);
    setDraftPlans((prev) => ({
      ...prev,
      [task.id]: current.filter((s) => s.id !== stepId),
    }));
  };

  const handleConfirmPlan = (task: AcademicTask) => {
    const finalSteps = getDraftSteps(task).filter((s) => s.title.trim().length > 0);
    if (finalSteps.length === 0) return;
    onConfirmPendingPlan(task.id, finalSteps);
    setDraftPlans((prev) => {
      const next = { ...prev };
      delete next[task.id];
      return next;
    });
  };

  const handleDiscardPlan = (taskId: string) => {
    onDiscardPendingPlan(taskId);
    setDraftPlans((prev) => {
      const next = { ...prev };
      delete next[taskId];
      return next;
    });
  };

  const handleAddStepSubmit = (task: AcademicTask) => {
    const title = (manualStepDraft[task.id] ?? "").trim();
    if (!title) return;
    onAddManualSubtask(task.id, title, toLocalDateString(new Date()), 15);
    setManualStepDraft((prev) => ({ ...prev, [task.id]: "" }));
  };

  return (
    <div className="space-y-4 pb-6">
      {/* Cabecera de sección */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex rounded-xl bg-slate-200/70 p-1">
          {(["activas", "todas", "entregadas"] as FilterMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setFilter(mode)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                filter === mode
                  ? "bg-white text-[#0f2942] shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {mode}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onOpenNewTask}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0f2942] px-3.5 py-2 text-xs font-semibold text-white shadow-2xs hover:bg-[#163a5f]"
        >
          <Plus className="h-4 w-4" />
          Nueva tarea
        </button>
      </div>

      {filteredTasks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-sm font-semibold text-[#0f2942]">No hay tareas en esta vista</p>
          <p className="mt-1 text-xs text-slate-500">
            Registra una nueva tarea académica para generar su plan de inicio anticipado.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredTasks.map((task) => {
            const expanded = isExpanded(task);
            const adherence = getTaskAdherencePct(task);
            const totalMinutes = getTaskTotalMinutes(task);
            const anticipation = getTaskAnticipationHours(task);
            const nextStep = task.subtasks.find((s) => !s.completed);
            const isDecomposing = decomposingTaskId === task.id;
            const taskError = decomposeError?.taskId === task.id ? decomposeError.message : null;
            const draftSteps = getDraftSteps(task);

            const priorityBadge =
              task.priority === "alta"
                ? "bg-rose-50 text-rose-700 border-rose-200/70"
                : task.priority === "media"
                  ? "bg-amber-50 text-amber-800 border-amber-200/70"
                  : "bg-slate-100 text-slate-600 border-slate-200";

            return (
              <article
                key={task.id}
                className={`rounded-2xl border bg-white p-4 shadow-2xs transition ${
                  task.pendingPlan
                    ? "border-amber-300 ring-2 ring-amber-100"
                    : "border-slate-200/80"
                }`}
              >
                {/* Fila superior de etiquetas */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-md bg-[#0f2942]/8 px-2 py-0.5 text-[11px] font-bold text-[#0f2942]">
                      {task.code}
                    </span>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                      {TASK_TYPE_LABELS[task.type]}
                    </span>
                    <span
                      className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${priorityBadge}`}
                    >
                      {PRIORITY_LABELS[task.priority]}
                    </span>
                  </div>

                  <span
                    className={`text-[11px] font-semibold ${
                      task.status === "entregada"
                        ? "text-emerald-700"
                        : "text-slate-600"
                    }`}
                  >
                    {task.status === "entregada"
                      ? "Entregada"
                      : formatDeadlineRelative(task.deadline)}
                  </span>
                </div>

                {/* Título y curso */}
                <div className="mt-2">
                  <h3
                    className={`text-sm font-bold leading-snug ${
                      task.status === "entregada"
                        ? "text-slate-500 line-through"
                        : "text-[#0f2942]"
                    }`}
                  >
                    {task.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">{task.course}</p>
                </div>

                {/* Metadatos temporales */}
                <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-slate-400" />
                    Plazo: {formatShortDateTime(task.deadline)}
                  </span>
                  {anticipation !== null && (
                    <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                      <Clock className="h-3.5 w-3.5" />
                      Iniciada {anticipation} h antes
                    </span>
                  )}
                  {totalMinutes > 0 && (
                    <span className="text-slate-500">{totalMinutes} min registrados</span>
                  )}
                </div>

                {/* Barra de progreso de pasos confirmados */}
                {task.subtasks.length > 0 && (
                  <div className="mt-3">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-medium text-slate-600">
                        Plan confirmado ({task.subtasks.filter((s) => s.completed).length}/
                        {task.subtasks.length} pasos)
                      </span>
                      <span className="font-semibold text-emerald-700">{adherence ?? 0}%</span>
                    </div>
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all"
                        style={{ width: `${adherence ?? 0}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Error de API al dividir */}
                {taskError && (
                  <div className="mt-3 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-800">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{taskError}</span>
                  </div>
                )}

                {/* Barra de acciones principales */}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {task.status !== "entregada" && (
                    <>
                      <button
                        type="button"
                        disabled={isDecomposing}
                        onClick={() => {
                          setExpandedIds((prev) => ({ ...prev, [task.id]: true }));
                          onDecomposeTask(task.id);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200 transition hover:bg-emerald-100 disabled:opacity-60"
                      >
                        {isDecomposing ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
                        )}
                        {isDecomposing
                          ? "Planificando..."
                          : task.subtasks.length > 0
                            ? "Re-planificar con IA"
                            : "Dividir con Agente IA"}
                      </button>

                      <button
                        type="button"
                        onClick={() => onStartFocus(task, nextStep)}
                        className="inline-flex items-center gap-1 rounded-xl bg-[#0f2942] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#163a5f]"
                      >
                        <Play className="h-3 w-3 fill-current" />
                        Iniciar 5 min
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={() => toggleExpanded(task.id, expanded)}
                    className="ml-auto inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                  >
                    {expanded ? "Ocultar" : "Detalle"}
                    {expanded ? (
                      <ChevronUp className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>

                {/* Sección expandible: RF3 confirmación + checklist + sesiones */}
                {expanded && (
                  <div className="mt-4 space-y-3 border-t border-slate-100 pt-3">
                    {/* RF3: Propuesta del Agente pendiente de confirmación humana */}
                    {task.pendingPlan && (
                      <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-3.5">
                        <div className="flex items-start gap-2">
                          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                          <div>
                            <p className="text-xs font-bold text-amber-950">
                              Propuesta del Agente IA · Supervisión humana (RF3)
                            </p>
                            <p className="mt-0.5 text-[11px] text-amber-900/90">
                              {task.pendingPlan.rationale}
                            </p>
                            <p className="mt-1 text-[11px] text-amber-800">
                              Edita cualquier paso o fecha y confirma para activar el plan.
                            </p>
                          </div>
                        </div>

                        <div className="mt-3 space-y-2">
                          {draftSteps.map((step, idx) => (
                            <div
                              key={step.id}
                              className="rounded-xl border border-amber-200/80 bg-white p-2.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[10px] font-bold uppercase tracking-wide text-emerald-700">
                                  {idx === 0 ? "Paso 1 · Inicio hoy" : `Paso ${idx + 1}`}
                                </span>
                                {draftSteps.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => removeDraftStep(task, step.id)}
                                    className="text-slate-400 hover:text-rose-600"
                                    aria-label="Quitar paso propuesto"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </div>
                              <input
                                type="text"
                                value={step.title}
                                onChange={(e) =>
                                  updateDraftStep(task, step.id, { title: e.target.value })
                                }
                                className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
                              />
                              <div className="mt-2 flex items-center gap-2">
                                <input
                                  type="date"
                                  value={step.dueDate}
                                  onChange={(e) =>
                                    updateDraftStep(task, step.id, { dueDate: e.target.value })
                                  }
                                  className="rounded-lg border border-slate-200 px-2 py-1 text-[11px] text-slate-700"
                                />
                                <div className="flex items-center gap-1 text-[11px] text-slate-600">
                                  <input
                                    type="number"
                                    min={5}
                                    max={120}
                                    value={step.estimatedMinutes}
                                    onChange={(e) =>
                                      updateDraftStep(task, step.id, {
                                        estimatedMinutes: Math.max(
                                          5,
                                          Number(e.target.value) || 5
                                        ),
                                      })
                                    }
                                    className="w-14 rounded-lg border border-slate-200 px-2 py-1 text-[11px] text-slate-700"
                                  />
                                  <span>min</span>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="mt-3 flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleConfirmPlan(task)}
                            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                          >
                            <Check className="h-4 w-4" />
                            Confirmar plan
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDiscardPlan(task.id)}
                            className="rounded-xl border border-amber-300 bg-white px-3 py-2 text-xs font-medium text-amber-900 hover:bg-amber-100/60"
                          >
                            Descartar
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Checklist de micropasos confirmados */}
                    <div>
                      <p className="text-xs font-semibold text-slate-700">
                        Micropasos confirmados
                      </p>
                      {task.subtasks.length === 0 ? (
                        <p className="mt-1.5 text-xs text-slate-500">
                          Aún no hay micropasos confirmados. Usa &ldquo;Dividir con Agente IA&rdquo; o agrega uno manualmente.
                        </p>
                      ) : (
                        <ul className="mt-2 space-y-1.5">
                          {task.subtasks.map((step) => (
                            <li
                              key={step.id}
                              className={`flex items-start gap-2.5 rounded-xl border p-2.5 ${
                                step.completed
                                  ? "border-emerald-100 bg-emerald-50/40"
                                  : "border-slate-100 bg-slate-50/70"
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => onToggleSubtask(task.id, step.id)}
                                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                                  step.completed
                                    ? "border-emerald-600 bg-emerald-600 text-white"
                                    : "border-slate-300 bg-white text-transparent hover:border-emerald-500"
                                }`}
                                aria-label={
                                  step.completed ? "Desmarcar paso" : "Marcar paso completado"
                                }
                              >
                                <Check className="h-3.5 w-3.5" />
                              </button>

                              <div className="min-w-0 flex-1">
                                <p
                                  className={`text-xs font-medium leading-snug ${
                                    step.completed
                                      ? "text-slate-400 line-through"
                                      : "text-slate-800"
                                  }`}
                                >
                                  {step.title}
                                </p>
                                <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] text-slate-500">
                                  <span>{formatShortDate(step.dueDate)}</span>
                                  <span>·</span>
                                  <span>{step.estimatedMinutes} min</span>
                                  {step.isFirstStep && (
                                    <span className="rounded bg-emerald-100 px-1.5 py-0.5 font-semibold text-emerald-800">
                                      1er paso
                                    </span>
                                  )}
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() => onDeleteSubtask(task.id, step.id)}
                                className="p-1 text-slate-400 hover:text-rose-600"
                                aria-label="Eliminar paso"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}

                      {/* Agregar micropaso manual */}
                      {task.status !== "entregada" && (
                        <div className="mt-2.5 flex gap-2">
                          <input
                            type="text"
                            value={manualStepDraft[task.id] ?? ""}
                            onChange={(e) =>
                              setManualStepDraft((prev) => ({
                                ...prev,
                                [task.id]: e.target.value,
                              }))
                            }
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                handleAddStepSubmit(task);
                              }
                            }}
                            placeholder="Añadir micropaso manual..."
                            className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => handleAddStepSubmit(task)}
                            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            Añadir
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Acciones secundarias de registro RF5 / CRUD */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {task.status !== "entregada" && (
                          <button
                            type="button"
                            onClick={() => onLogQuickSession(task.id, 15)}
                            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                          >
                            +15 min sesión
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onToggleDelivered(task.id)}
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                            task.status === "entregada"
                              ? "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                              : "bg-emerald-600 text-white hover:bg-emerald-700"
                          }`}
                        >
                          {task.status === "entregada" ? (
                            <>
                              <Undo2 className="h-3 w-3" />
                              Reabrir
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="h-3 w-3" />
                              Marcar entregada
                            </>
                          )}
                        </button>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEditTask(task)}
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteTask(task.id)}
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Eliminar
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
