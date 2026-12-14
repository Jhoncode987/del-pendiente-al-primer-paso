"use client";

import {
  Award,
  CheckCircle2,
  Clock,
  Flame,
  Hourglass,
  RotateCcw,
  Sparkles,
  Target,
} from "lucide-react";
import { AcademicTask } from "@/types/academic";
import {
  getTaskAdherencePct,
  getTaskAnticipationHours,
  getTaskLast24hEffortPct,
  getTaskTotalMinutes,
  isTaskOnTime,
  OverallMetrics,
} from "@/lib/metrics";

interface ProgressViewProps {
  tasks: AcademicTask[];
  metrics: OverallMetrics;
  onResetDemo: () => void;
}

export default function ProgressView({
  tasks,
  metrics,
  onResetDemo,
}: ProgressViewProps) {
  const adherenceOk = metrics.adherencePct !== null && metrics.adherencePct >= 60;
  const anticipatedPct =
    metrics.last24hEffortPct !== null ? Math.max(0, 100 - metrics.last24hEffortPct) : null;

  return (
    <div className="space-y-4 pb-6">
      {/* Encabezado de indicadores RF6 */}
      <div className="rounded-2xl bg-[#0f2942] p-4 text-white shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-300">
              Indicadores conductuales (RF6)
            </p>
            <h2 className="mt-0.5 text-base font-bold">Seguimiento de planificación</h2>
          </div>
          <div className="flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-1.5">
            <Flame className="h-4 w-4 text-amber-300" />
            <span className="text-sm font-bold tabular-nums">{metrics.streakDays} d</span>
          </div>
        </div>
        <p className="mt-1.5 text-xs text-slate-300">
          Métricas calculadas localmente a partir de tus marcas de inicio real, sesiones y pasos confirmados.
        </p>
      </div>

      {/* Tarjeta principal: Adherencia al plan (Meta tesis >= 60%) */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Target className="h-4 w-4 text-emerald-600" />
            <h3 className="text-xs font-bold text-[#0f2942]">Adherencia al plan</h3>
          </div>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
              adherenceOk
                ? "bg-emerald-50 text-emerald-700"
                : "bg-slate-100 text-slate-600"
            }`}
          >
            Meta ≥ 60%
          </span>
        </div>

        <div className="mt-2 flex items-baseline justify-between">
          <p className="text-2xl font-bold text-[#0f2942] tabular-nums">
            {metrics.adherencePct !== null ? `${metrics.adherencePct}%` : "Sin datos"}
          </p>
          <p className="text-xs text-slate-500">
            {metrics.completedSteps} de {metrics.totalConfirmedSteps} micropasos completados
          </p>
        </div>

        <div className="relative mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all"
            style={{ width: `${metrics.adherencePct ?? 0}%` }}
          />
          {/* Línea de referencia 60% */}
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-[#0f2942]/60"
            style={{ left: "60%" }}
            title="Umbral meta 60%"
          />
        </div>
      </section>

      {/* Grid de 4 KPIs clave */}
      <section className="grid grid-cols-2 gap-2.5">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
          <div className="flex items-center gap-1.5 text-slate-500">
            <Clock className="h-3.5 w-3.5 text-emerald-600" />
            <span className="text-[11px] font-semibold">Anticipación mediana</span>
          </div>
          <p className="mt-1.5 text-xl font-bold text-[#0f2942] tabular-nums">
            {metrics.medianAnticipationHours !== null
              ? `${metrics.medianAnticipationHours} h`
              : "—"}
          </p>
          <p className="mt-0.5 text-[10px] text-slate-500">
            {metrics.startedEarlyCount} tarea(s) iniciada(s) ≥ 24 h antes
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
          <div className="flex items-center gap-1.5 text-slate-500">
            <Award className="h-3.5 w-3.5 text-[#0f2942]" />
            <span className="text-[11px] font-semibold">Puntualidad</span>
          </div>
          <p className="mt-1.5 text-xl font-bold text-[#0f2942] tabular-nums">
            {metrics.punctualityPct !== null ? `${metrics.punctualityPct}%` : "—"}
          </p>
          <p className="mt-0.5 text-[10px] text-slate-500">
            {metrics.onTimeDeliveredCount}/{metrics.deliveredTasks} entregas a tiempo
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
          <div className="flex items-center gap-1.5 text-slate-500">
            <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
            <span className="text-[11px] font-semibold">Planes aceptados</span>
          </div>
          <p className="mt-1.5 text-xl font-bold text-[#0f2942] tabular-nums">
            {metrics.planAcceptancePct !== null ? `${metrics.planAcceptancePct}%` : "—"}
          </p>
          <p className="mt-0.5 text-[10px] text-slate-500">
            {metrics.plansAcceptedTotal}/{metrics.plansProposedTotal} propuestos por IA
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
          <div className="flex items-center gap-1.5 text-slate-500">
            <Hourglass className="h-3.5 w-3.5 text-[#0f2942]" />
            <span className="text-[11px] font-semibold">Tiempo enfocado</span>
          </div>
          <p className="mt-1.5 text-xl font-bold text-[#0f2942] tabular-nums">
            {metrics.totalFocusMinutes} min
          </p>
          <p className="mt-0.5 text-[10px] text-slate-500">
            {metrics.startedTasksCount}/{metrics.totalTasks} tareas iniciadas
          </p>
        </div>
      </section>

      {/* Distribución temporal del esfuerzo (Trabajo anticipado vs Últimas 24 h) */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold text-[#0f2942]">
            Esfuerzo en las últimas 24 h previas al plazo
          </h3>
          <span className="text-xs font-bold text-[#0f2942] tabular-nums">
            {metrics.last24hEffortPct !== null ? `${metrics.last24hEffortPct}%` : "—"}
          </span>
        </div>
        <p className="mt-0.5 text-[11px] text-slate-500">
          Menor porcentaje indica mejor distribución anticipada y menos presión de último día.
        </p>

        {anticipatedPct !== null && metrics.last24hEffortPct !== null ? (
          <>
            <div className="mt-3 flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="bg-emerald-500 transition-all"
                style={{ width: `${anticipatedPct}%` }}
                title={`Trabajo anticipado: ${anticipatedPct}%`}
              />
              <div
                className="bg-amber-400 transition-all"
                style={{ width: `${metrics.last24hEffortPct}%` }}
                title={`Últimas 24 h: ${metrics.last24hEffortPct}%`}
              />
            </div>
            <div className="mt-2 flex items-center justify-between text-[11px]">
              <span className="inline-flex items-center gap-1.5 text-emerald-800">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Anticipado: {anticipatedPct}%
              </span>
              <span className="inline-flex items-center gap-1.5 text-amber-800">
                <span className="h-2 w-2 rounded-full bg-amber-400" />
                Últimas 24 h: {metrics.last24hEffortPct}%
              </span>
            </div>
          </>
        ) : (
          <p className="mt-2.5 rounded-xl bg-slate-50 p-2.5 text-xs text-slate-500">
            Registra sesiones de enfoque para calcular la distribución temporal de tu esfuerzo.
          </p>
        )}
      </section>

      {/* Ficha de registro por tarea (Anexo B1 resumido) */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
        <h3 className="text-xs font-bold text-[#0f2942]">Registro conductual por tarea</h3>
        <div className="mt-3 space-y-2">
          {tasks.map((task) => {
            const anticipation = getTaskAnticipationHours(task);
            const adherence = getTaskAdherencePct(task);
            const last24 = getTaskLast24hEffortPct(task);
            const mins = getTaskTotalMinutes(task);
            const onTime = isTaskOnTime(task);

            return (
              <div
                key={task.id}
                className="rounded-xl border border-slate-100 bg-slate-50/70 p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-xs font-semibold text-[#0f2942]">
                    {task.code} · {task.title}
                  </p>
                  {task.status === "entregada" && (
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        onTime
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-rose-100 text-rose-800"
                      }`}
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      {onTime ? "Puntual" : "Tardía"}
                    </span>
                  )}
                </div>
                <div className="mt-1.5 grid grid-cols-3 gap-2 text-[11px] text-slate-600">
                  <div>
                    <span className="block text-[10px] text-slate-400">Anticipación</span>
                    <span className="font-semibold text-slate-800">
                      {anticipation !== null ? `${anticipation} h` : "Sin iniciar"}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-400">Adherencia</span>
                    <span className="font-semibold text-slate-800">
                      {adherence !== null ? `${adherence}%` : "Sin plan"}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-400">Últimas 24 h</span>
                    <span className="font-semibold text-slate-800">
                      {last24 !== null ? `${last24}% (${mins}m)` : "—"}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Opción de reiniciar datos demo */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#0f2942]">Datos locales (Demo)</p>
            <p className="text-[11px] text-slate-500">
              Restaura las 4 tareas universitarias precargadas y limpia el historial local.
            </p>
          </div>
          <button
            type="button"
            onClick={onResetDemo}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reiniciar demo
          </button>
        </div>
      </div>
    </div>
  );
}
