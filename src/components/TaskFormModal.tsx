"use client";

import { useState } from "react";
import { ShieldCheck, X } from "lucide-react";
import {
  AcademicTask,
  PRIORITY_LABELS,
  TASK_TYPE_LABELS,
  TaskPriority,
  TaskType,
} from "@/types/academic";

interface TaskFormModalProps {
  initialTask?: AcademicTask | null;
  onClose: () => void;
  onSave: (data: {
    id?: string;
    title: string;
    course: string;
    type: TaskType;
    priority: TaskPriority;
    deadline: string;
  }) => void;
}

function toDatetimeLocalValue(iso?: string): string {
  const date = iso ? new Date(iso) : new Date(Date.now() + 72 * 60 * 60 * 1000);
  const offsetMs = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

export default function TaskFormModal({
  initialTask,
  onClose,
  onSave,
}: TaskFormModalProps) {
  const [title, setTitle] = useState(initialTask?.title ?? "");
  const [course, setCourse] = useState(initialTask?.course ?? "");
  const [type, setType] = useState<TaskType>(initialTask?.type ?? "informe");
  const [priority, setPriority] = useState<TaskPriority>(initialTask?.priority ?? "alta");
  const [deadlineLocal, setDeadlineLocal] = useState(
    toDatetimeLocalValue(initialTask?.deadline)
  );
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    const trimmedCourse = course.trim();
    if (!trimmedTitle) {
      setError("Ingresa un título genérico para la tarea académica.");
      return;
    }
    if (!trimmedCourse) {
      setError("Indica la asignatura o sigla del curso.");
      return;
    }
    if (!deadlineLocal) {
      setError("Selecciona la fecha y hora límite oficial.");
      return;
    }

    const parsedDate = new Date(deadlineLocal);
    if (Number.isNaN(parsedDate.getTime())) {
      setError("Fecha límite inválida.");
      return;
    }

    onSave({
      id: initialTask?.id,
      title: trimmedTitle,
      course: trimmedCourse,
      type,
      priority,
      deadline: parsedDate.toISOString(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={initialTask ? "Editar tarea académica" : "Registrar tarea académica"}
    >
      <div className="w-full max-w-md rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[#0f2942]">
              {initialTask ? "Editar tarea académica" : "Nueva tarea académica"}
            </h2>
            <p className="text-xs text-slate-500">
              RF1 · Registro estructurado con fecha límite oficial
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Cerrar formulario"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Título genérico de la tarea
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej. Informe de laboratorio sobre normalización"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none"
              maxLength={120}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Curso / Asignatura
            </label>
            <input
              type="text"
              value={course}
              onChange={(e) => setCourse(e.target.value)}
              placeholder="Ej. IS-482 · Seminario de Tesis I"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none"
              maxLength={80}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Tipo de entregable
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as TaskType)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
              >
                {(Object.keys(TASK_TYPE_LABELS) as TaskType[]).map((key) => (
                  <option key={key} value={key}>
                    {TASK_TYPE_LABELS[key]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Prioridad
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
              >
                {(Object.keys(PRIORITY_LABELS) as TaskPriority[]).map((key) => (
                  <option key={key} value={key}>
                    {PRIORITY_LABELS[key]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Fecha y hora límite oficial
            </label>
            <input
              type="datetime-local"
              value={deadlineLocal}
              onChange={(e) => setDeadlineLocal(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex items-start gap-2 rounded-xl bg-slate-50 p-2.5 text-[11px] text-slate-600">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <span>
              <strong>Privacidad (D.S. 016-2024-JUS):</strong> usa títulos genéricos sin nombres
              propios ni códigos de terceros; tus datos se guardan localmente.
            </span>
          </div>

          {error && (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {error}
            </p>
          )}

          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex-1 rounded-xl bg-[#0f2942] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#163a5f]"
            >
              {initialTask ? "Guardar cambios" : "Registrar tarea"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
