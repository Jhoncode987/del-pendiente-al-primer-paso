"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  Bot,
  CheckSquare,
  GraduationCap,
  Home,
  LogOut,
  RotateCcw,
} from "lucide-react";
import {
  AcademicTask,
  AppTab,
  ChatMessage,
  MinimizedTaskContext,
  Subtask,
  TaskPriority,
  TaskType,
} from "@/types/academic";
import { computeOverallMetrics, toLocalDateString } from "@/lib/metrics";
import {
  loadChatFromStorage,
  loadTasksFromStorage,
  resetAllDemoStorage,
  saveChatToStorage,
  saveTasksToStorage,
} from "@/lib/storage";
import { createInitialChatMessages } from "@/lib/seedData";
import {
  AuthSession,
  clearActiveSession,
  loadActiveSession,
} from "@/lib/auth";
import AuthScreen from "@/components/AuthScreen";
import DashboardView from "@/components/DashboardView";
import TasksView from "@/components/TasksView";
import AgentChatView from "@/components/AgentChatView";
import ProgressView from "@/components/ProgressView";
import FocusTimerModal from "@/components/FocusTimerModal";
import TaskFormModal from "@/components/TaskFormModal";

const NAV_ITEMS: Array<{ id: AppTab; label: string; icon: typeof Home }> = [
  { id: "inicio", label: "Inicio", icon: Home },
  { id: "tareas", label: "Tareas", icon: CheckSquare },
  { id: "agente", label: "Agente IA", icon: Bot },
  { id: "progreso", label: "Progreso", icon: BarChart3 },
];

export default function AppShell() {
  const [hydrated, setHydrated] = useState(false);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [activeTab, setActiveTab] = useState<AppTab>("inicio");
  const [tasks, setTasks] = useState<AcademicTask[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [apiConfigured, setApiConfigured] = useState<boolean | null>(null);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);

  // Modales y estados de acción
  const [focusTarget, setFocusTarget] = useState<{
    task: AcademicTask;
    subtask?: Subtask;
  } | null>(null);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<AcademicTask | null>(null);

  // Estados de llamadas reales a /api/agent
  const [decomposingTaskId, setDecomposingTaskId] = useState<string | null>(null);
  const [decomposeError, setDecomposeError] = useState<{
    taskId: string;
    message: string;
  } | null>(null);
  const [isChatSending, setIsChatSending] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    setSession(loadActiveSession());
    setTasks(loadTasksFromStorage());
    setMessages(loadChatFromStorage());
    setHydrated(true);

    if (typeof window !== "undefined" && "Notification" in window) {
      setNotificationsEnabled(window.Notification.permission === "granted");
    }

    fetch("/api/agent")
      .then((res) => res.json())
      .then((data: { configured?: boolean }) => {
        setApiConfigured(Boolean(data.configured));
      })
      .catch(() => {
        setApiConfigured(null);
      });
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveTasksToStorage(tasks);
  }, [tasks, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveChatToStorage(messages);
  }, [messages, hydrated]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((current) => (current === msg ? null : current));
    }, 3200);
  };

  const metrics = useMemo(() => computeOverallMetrics(tasks), [tasks]);

  // CRUD tareas (RF1)
  const handleSaveTask = (data: {
    id?: string;
    title: string;
    course: string;
    type: TaskType;
    priority: TaskPriority;
    deadline: string;
  }) => {
    if (data.id) {
      setTasks((prev) =>
        prev.map((t) =>
          t.id === data.id
            ? {
                ...t,
                title: data.title,
                course: data.course,
                type: data.type,
                priority: data.priority,
                deadline: data.deadline,
              }
            : t
        )
      );
      showToast("Tarea actualizada.");
    } else {
      const nextNum = tasks.length + 1;
      const newTask: AcademicTask = {
        id: `task-${Date.now()}`,
        code: `T-${String(nextNum).padStart(2, "0")}`,
        title: data.title,
        course: data.course,
        type: data.type,
        priority: data.priority,
        deadline: data.deadline,
        createdAt: new Date().toISOString(),
        status: "pendiente",
        subtasks: [],
        plansProposedCount: 0,
        plansAcceptedCount: 0,
        sessions: [],
      };
      setTasks((prev) => [newTask, ...prev]);
      showToast("Tarea registrada. Ya puedes dividirla con el Agente IA.");
    }
    setTaskModalOpen(false);
    setEditingTask(null);
  };

  const handleDeleteTask = (taskId: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
    showToast("Tarea eliminada.");
  };

  // RF2: Dividir con Agente IA (llama a /api/agent)
  const handleDecomposeTask = async (taskId: string) => {
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;

    setDecomposingTaskId(taskId);
    setDecomposeError(null);

    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "decompose",
          task: {
            title: task.title,
            course: task.course,
            type: task.type,
            priority: task.priority,
            deadline: task.deadline,
          },
          todayDate: toLocalDateString(new Date()),
        }),
      });

      const data = (await res.json()) as {
        rationale?: string;
        steps?: Subtask[];
        error?: string;
        code?: string;
      };

      if (!res.ok || !data.steps) {
        if (data.code === "MISSING_API_KEY") {
          setApiConfigured(false);
        }
        setDecomposeError({
          taskId,
          message: data.error ?? "No se pudo generar el plan con el Agente IA.",
        });
        return;
      }

      setApiConfigured(true);
      setTasks((prev) =>
        prev.map((t) =>
          t.id === taskId
            ? {
                ...t,
                plansProposedCount: t.plansProposedCount + 1,
                pendingPlan: {
                  proposedAt: new Date().toISOString(),
                  rationale:
                    data.rationale ??
                    "Plan propuesto con primer paso breve para hoy. Revisa y confirma.",
                  steps: data.steps!,
                },
              }
            : t
        )
      );
      setActiveTab("tareas");
      showToast("Propuesta lista. Revisa y confirma el plan (RF3).");
    } catch {
      setDecomposeError({
        taskId,
        message: "Error de conexión al contactar /api/agent. Verifica tu red.",
      });
    } finally {
      setDecomposingTaskId(null);
    }
  };

  // RF3: Confirmación humana obligatoria
  const handleConfirmPendingPlan = (taskId: string, editedSteps: Subtask[]) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? {
              ...t,
              subtasks: editedSteps.map((s, idx) => ({
                ...s,
                isFirstStep: idx === 0,
              })),
              pendingPlan: undefined,
              plansAcceptedCount: t.plansAcceptedCount + 1,
            }
          : t
      )
    );
    showToast("Plan confirmado y guardado en tu tarea.");
  };

  const handleDiscardPendingPlan = (taskId: string) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, pendingPlan: undefined } : t))
    );
    showToast("Propuesta descartada.");
  };

  // RF5: Marcar subtareas y registrar sesiones / inicio real
  const handleToggleSubtask = (taskId: string, subtaskId: string) => {
    const nowISO = new Date().toISOString();
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== taskId) return t;
        let becameCompleted = false;
        const updatedSubtasks = t.subtasks.map((s) => {
          if (s.id !== subtaskId) return s;
          const nextCompleted = !s.completed;
          if (nextCompleted) becameCompleted = true;
          return {
            ...s,
            completed: nextCompleted,
            completedAt: nextCompleted ? nowISO : undefined,
          };
        });

        return {
          ...t,
          startedAt: t.startedAt ?? (becameCompleted ? nowISO : undefined),
          status:
            t.status === "pendiente" && becameCompleted ? "en_progreso" : t.status,
          subtasks: updatedSubtasks,
        };
      })
    );
  };

  const handleAddManualSubtask = (
    taskId: string,
    title: string,
    dueDate: string,
    minutes: number
  ) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? {
              ...t,
              subtasks: [
                ...t.subtasks,
                {
                  id: `manual-${Date.now()}`,
                  title,
                  dueDate,
                  estimatedMinutes: minutes,
                  completed: false,
                  isFirstStep: t.subtasks.length === 0,
                },
              ],
            }
          : t
      )
    );
  };

  const handleDeleteSubtask = (taskId: string, subtaskId: string) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? { ...t, subtasks: t.subtasks.filter((s) => s.id !== subtaskId) }
          : t
      )
    );
  };

  const handleCompleteFocusSession = (payload: {
    taskId: string;
    subtaskId?: string;
    durationMinutes: number;
    startedAtISO: string;
    markStepCompleted: boolean;
  }) => {
    const endedAtISO = new Date().toISOString();
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== payload.taskId) return t;
        const newSession = {
          id: `ses-${Date.now()}`,
          startedAt: payload.startedAtISO,
          endedAt: endedAtISO,
          durationMinutes: payload.durationMinutes,
          subtaskId: payload.subtaskId,
        };
        const updatedSubtasks =
          payload.markStepCompleted && payload.subtaskId
            ? t.subtasks.map((s) =>
                s.id === payload.subtaskId
                  ? { ...s, completed: true, completedAt: endedAtISO }
                  : s
              )
            : t.subtasks;

        return {
          ...t,
          startedAt: t.startedAt ?? payload.startedAtISO,
          status: t.status === "pendiente" ? "en_progreso" : t.status,
          sessions: [...t.sessions, newSession],
          subtasks: updatedSubtasks,
        };
      })
    );
    setFocusTarget(null);
    showToast(`Sesión de ${payload.durationMinutes} min registrada.`);
  };

  const handleLogQuickSession = (taskId: string, minutes: number) => {
    const now = new Date();
    const start = new Date(now.getTime() - minutes * 60 * 1000).toISOString();
    const end = now.toISOString();
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? {
              ...t,
              startedAt: t.startedAt ?? start,
              status: t.status === "pendiente" ? "en_progreso" : t.status,
              sessions: [
                ...t.sessions,
                {
                  id: `ses-q-${Date.now()}`,
                  startedAt: start,
                  endedAt: end,
                  durationMinutes: minutes,
                },
              ],
            }
          : t
      )
    );
    showToast(`+${minutes} min registrados en la tarea.`);
  };

  const handleToggleDelivered = (taskId: string) => {
    const nowISO = new Date().toISOString();
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== taskId) return t;
        if (t.status === "entregada") {
          return {
            ...t,
            status: t.startedAt ? "en_progreso" : "pendiente",
            deliveredAt: undefined,
          };
        }
        return {
          ...t,
          startedAt: t.startedAt ?? nowISO,
          deliveredAt: nowISO,
          status: "entregada",
        };
      })
    );
  };

  // Chat con Agente IA (contexto minimizado)
  const handleSendChatMessage = async (content: string) => {
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content,
      createdAt: new Date().toISOString(),
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setIsChatSending(true);

    const tasksContext: MinimizedTaskContext[] = tasks.map((t) => ({
      code: t.code,
      title: t.title,
      course: t.course,
      type: t.type,
      priority: t.priority,
      deadline: t.deadline,
      status: t.status,
      started: Boolean(t.startedAt),
      confirmedSteps: t.subtasks.length,
      completedSteps: t.subtasks.filter((s) => s.completed).length,
      nextStepTitle: t.subtasks.find((s) => !s.completed)?.title,
    }));

    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "chat",
          messages: nextHistory
            .filter((m) => !m.isError)
            .slice(-10)
            .map((m) => ({ role: m.role, content: m.content })),
          tasksContext,
          todayDate: toLocalDateString(new Date()),
        }),
      });

      const data = (await res.json()) as {
        reply?: string;
        error?: string;
        code?: string;
      };

      if (!res.ok || !data.reply) {
        if (data.code === "MISSING_API_KEY") {
          setApiConfigured(false);
        }
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: "assistant",
            content: data.error ?? "No se pudo obtener respuesta del agente.",
            createdAt: new Date().toISOString(),
            isError: true,
          },
        ]);
        return;
      }

      setApiConfigured(true);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: data.reply!,
          createdAt: new Date().toISOString(),
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-net-${Date.now()}`,
          role: "assistant",
          content: "Error de conexión con el servidor. Verifica tu conexión e inténtalo nuevamente.",
          createdAt: new Date().toISOString(),
          isError: true,
        },
      ]);
    } finally {
      setIsChatSending(false);
    }
  };

  const handleClearChat = () => {
    setMessages(createInitialChatMessages());
    showToast("Conversación reiniciada.");
  };

  const handleResetDemo = () => {
    const reset = resetAllDemoStorage();
    setTasks(reset.tasks);
    setMessages(reset.messages);
    setDecomposeError(null);
    showToast("Datos demo universitarios restaurados.");
  };

  const handleEnableNotifications = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      showToast("Este navegador no soporta notificaciones locales.");
      return;
    }
    const perm = await window.Notification.requestPermission();
    const granted = perm === "granted";
    setNotificationsEnabled(granted);
    if (granted) {
      new window.Notification("Del pendiente al primer paso", {
        body: "Recordatorios de inicio anticipado activados.",
      });
    } else {
      showToast("Permiso de notificaciones no concedido.");
    }
  };

  const handleLogout = () => {
    clearActiveSession();
    setSession(null);
    setActiveTab("inicio");
    setFocusTarget(null);
    setTaskModalOpen(false);
    setEditingTask(null);
  };

  if (!hydrated) {
    return (
      <div className="flex min-h-dvh w-full items-center justify-center bg-[#eef2f6]">
        <div className="flex flex-col items-center gap-3">
          <div className="flex h-12 w-12 animate-pulse items-center justify-center rounded-2xl bg-[#0f2942] text-emerald-300">
            <GraduationCap className="h-6 w-6" />
          </div>
          <p className="text-xs font-medium text-slate-500">Cargando espacio académico...</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <AuthScreen
        onAuthenticated={(newSession) => {
          setSession(newSession);
          setActiveTab("inicio");
        }}
      />
    );
  }

  return (
    <div className="min-h-dvh w-full bg-[#eef2f6] md:py-5">
      {/* Contenedor Mobile-First (marco limpio en escritorio, pantalla completa en móvil) */}
      <div className="relative mx-auto flex min-h-dvh w-full max-w-md flex-col bg-[#f8fafc] md:min-h-[calc(100dvh-2.5rem)] md:overflow-hidden md:rounded-[30px] md:border md:border-slate-200/90 md:shadow-xl">
        {/* Top bar académica minimalista */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 py-3 backdrop-blur-md">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0f2942] text-emerald-300 shadow-2xs">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-sm font-bold leading-tight text-[#0f2942]">
                Del pendiente al primer paso
              </h1>
              <p className="text-[11px] text-slate-500">
                Planificación académica con Agente IA
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleResetDemo}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-medium text-slate-600 transition hover:bg-slate-100 hover:text-[#0f2942]"
              title="Reiniciar datos demo"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Demo</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Salir</span>
            </button>
          </div>
        </header>

        {/* Contenido principal */}
        <main className="flex-1 overflow-y-auto px-4 pt-4 pb-24">
          {activeTab === "inicio" && (
            <DashboardView
              userName={session.name}
              tasks={tasks}
              metrics={metrics}
              onStartFocus={(task, subtask) => setFocusTarget({ task, subtask })}
              onNavigateTab={setActiveTab}
              onDecomposeTask={handleDecomposeTask}
              decomposingTaskId={decomposingTaskId}
              onToggleSubtask={handleToggleSubtask}
              onNotifyPermission={handleEnableNotifications}
              notificationsEnabled={notificationsEnabled}
            />
          )}

          {activeTab === "tareas" && (
            <TasksView
              tasks={tasks}
              decomposingTaskId={decomposingTaskId}
              decomposeError={decomposeError}
              onOpenNewTask={() => {
                setEditingTask(null);
                setTaskModalOpen(true);
              }}
              onEditTask={(task) => {
                setEditingTask(task);
                setTaskModalOpen(true);
              }}
              onDeleteTask={handleDeleteTask}
              onDecomposeTask={handleDecomposeTask}
              onConfirmPendingPlan={handleConfirmPendingPlan}
              onDiscardPendingPlan={handleDiscardPendingPlan}
              onToggleSubtask={handleToggleSubtask}
              onAddManualSubtask={handleAddManualSubtask}
              onDeleteSubtask={handleDeleteSubtask}
              onStartFocus={(task, subtask) => setFocusTarget({ task, subtask })}
              onLogQuickSession={handleLogQuickSession}
              onToggleDelivered={handleToggleDelivered}
            />
          )}

          {activeTab === "agente" && (
            <AgentChatView
              messages={messages}
              isSending={isChatSending}
              apiConfigured={apiConfigured}
              onSendMessage={handleSendChatMessage}
              onClearChat={handleClearChat}
            />
          )}

          {activeTab === "progreso" && (
            <ProgressView
              tasks={tasks}
              metrics={metrics}
              onResetDemo={handleResetDemo}
            />
          )}
        </main>

        {/* Toast de confirmación sutil */}
        {toast && (
          <div className="pointer-events-none fixed bottom-20 left-1/2 z-40 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 rounded-2xl bg-[#0f2942] px-4 py-2.5 text-center text-xs font-medium text-white shadow-lg">
            {toast}
          </div>
        )}

        {/* Barra de navegación inferior fija */}
        <nav
          aria-label="Navegación principal"
          className="fixed right-0 bottom-0 left-0 z-30 mx-auto max-w-md border-t border-slate-200/90 bg-white/95 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-md md:sticky"
        >
          <div className="grid grid-cols-4 gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex flex-col items-center justify-center gap-0.5 rounded-2xl py-1.5 text-[11px] font-semibold transition ${
                    active
                      ? "bg-emerald-50 text-emerald-700"
                      : "text-slate-500 hover:bg-slate-50 hover:text-[#0f2942]"
                  }`}
                >
                  <Icon
                    className={`h-5 w-5 ${active ? "text-emerald-600" : "text-slate-400"}`}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>

      {/* Modal de Temporizador de Primer Paso */}
      {focusTarget && (
        <FocusTimerModal
          task={focusTarget.task}
          subtask={focusTarget.subtask}
          onClose={() => setFocusTarget(null)}
          onCompleteSession={handleCompleteFocusSession}
        />
      )}

      {/* Modal de Crear / Editar Tarea */}
      {taskModalOpen && (
        <TaskFormModal
          initialTask={editingTask}
          onClose={() => {
            setTaskModalOpen(false);
            setEditingTask(null);
          }}
          onSave={handleSaveTask}
        />
      )}
    </div>
  );
}
