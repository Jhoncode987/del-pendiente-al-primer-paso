"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Pause, Play, RotateCcw, Timer, X } from "lucide-react";
import { AcademicTask, Subtask } from "@/types/academic";

interface FocusTimerModalProps {
  task: AcademicTask;
  subtask?: Subtask;
  onClose: () => void;
  onCompleteSession: (payload: {
    taskId: string;
    subtaskId?: string;
    durationMinutes: number;
    startedAtISO: string;
    markStepCompleted: boolean;
  }) => void;
}

const PRESETS = [
  { minutes: 5, label: "5 min · Inicio rápido" },
  { minutes: 10, label: "10 min" },
  { minutes: 15, label: "15 min" },
  { minutes: 25, label: "25 min" },
];

export default function FocusTimerModal({
  task,
  subtask,
  onClose,
  onCompleteSession,
}: FocusTimerModalProps) {
  const initialMins =
    subtask && subtask.estimatedMinutes >= 5 && subtask.estimatedMinutes <= 10
      ? subtask.estimatedMinutes
      : 5;

  const [selectedMinutes, setSelectedMinutes] = useState<number>(initialMins);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(initialMins * 60);
  const [isRunning, setIsRunning] = useState<boolean>(true);
  const [markStepCompleted, setMarkStepCompleted] = useState<boolean>(Boolean(subtask && !subtask.completed));
  const startedAtRef = useRef<string>(new Date().toISOString());

  useEffect(() => {
    if (!isRunning) return;
    const interval = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isRunning]);

  const totalSeconds = selectedMinutes * 60;
  const elapsedSeconds = Math.max(0, totalSeconds - remainingSeconds);
  const progressPct = totalSeconds > 0 ? Math.min(100, (elapsedSeconds / totalSeconds) * 100) : 0;

  const minsDisplay = String(Math.floor(remainingSeconds / 60)).padStart(2, "0");
  const secsDisplay = String(remainingSeconds % 60).padStart(2, "0");

  const handleSelectPreset = (minutes: number) => {
    setSelectedMinutes(minutes);
    setRemainingSeconds(minutes * 60);
    setIsRunning(false);
  };

  const handleReset = () => {
    setRemainingSeconds(selectedMinutes * 60);
    setIsRunning(false);
  };

  const handleSave = () => {
    const recordedMinutes =
      remainingSeconds === 0
        ? selectedMinutes
        : Math.max(1, Math.round(elapsedSeconds / 60) || selectedMinutes);

    onCompleteSession({
      taskId: task.id,
      subtaskId: subtask?.id,
      durationMinutes: recordedMinutes,
      startedAtISO: startedAtRef.current,
      markStepCompleted: Boolean(subtask && markStepCompleted),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Temporizador de primer paso"
    >
      <div className="w-full max-w-md rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
              <Timer className="h-3.5 w-3.5" />
              Bloque de inicio anticipado
            </span>
            <h2 className="mt-2 text-base font-bold text-[#0f2942] leading-snug">
              {task.title}
            </h2>
            <p className="text-xs text-slate-500">{task.course}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Cerrar temporizador"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {subtask && (
          <div className="mt-3 rounded-2xl border border-emerald-100 bg-emerald-50/60 p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-800">
              Micropaso objetivo
            </p>
            <p className="mt-0.5 text-sm font-medium text-slate-800">{subtask.title}</p>
            {subtask.implementationCue && (
              <p className="mt-1 text-xs text-slate-600">{subtask.implementationCue}</p>
            )}
          </div>
        )}

        <div className="mt-4 flex flex-wrap justify-center gap-1.5">
          {PRESETS.map((preset) => (
            <button
              key={preset.minutes}
              type="button"
              onClick={() => handleSelectPreset(preset.minutes)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                selectedMinutes === preset.minutes
                  ? "bg-[#0f2942] text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="my-5 flex flex-col items-center">
          <div className="relative flex h-40 w-40 items-center justify-center rounded-full bg-slate-50 ring-8 ring-slate-100">
            <svg className="absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 120 120">
              <circle
                cx="60"
                cy="60"
                r="52"
                fill="none"
                stroke="#e2e8f0"
                strokeWidth="7"
              />
              <circle
                cx="60"
                cy="60"
                r="52"
                fill="none"
                stroke="#059669"
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 52}
                strokeDashoffset={2 * Math.PI * 52 * (1 - progressPct / 100)}
                className="transition-all duration-500"
              />
            </svg>
            <div className="text-center">
              <p className="text-4xl font-bold tabular-nums tracking-tight text-[#0f2942]">
                {minsDisplay}:{secsDisplay}
              </p>
              <p className="mt-1 text-[11px] font-medium text-slate-500">
                {remainingSeconds === 0
                  ? "¡Bloque completado!"
                  : isRunning
                    ? "En enfoque"
                    : "En pausa"}
              </p>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsRunning((r) => !r)}
              disabled={remainingSeconds === 0}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0f2942] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#163a5f] disabled:opacity-40"
            >
              {isRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {isRunning ? "Pausar" : "Reanudar"}
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-4 w-4" />
              Reiniciar
            </button>
          </div>
        </div>

        {subtask && !subtask.completed && (
          <label className="mb-4 flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={markStepCompleted}
              onChange={(e) => setMarkStepCompleted(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
            <span>Marcar también este micropaso como completado al guardar</span>
          </label>
        )}

        <button
          type="button"
          onClick={handleSave}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
        >
          <CheckCircle2 className="h-4 w-4" />
          Registrar avance e inicio real
        </button>
        <p className="mt-2 text-center text-[11px] text-slate-500">
          Se guardará la marca de inicio efectivo (RF5) y los minutos para tus métricas.
        </p>
      </div>
    </div>
  );
}
