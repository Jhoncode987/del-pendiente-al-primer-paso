import { AcademicTask, ChatMessage } from "@/types/academic";
import { toLocalDateString } from "@/lib/metrics";

function offsetHoursISO(hoursFromNow: number): string {
  const d = new Date(Date.now() + hoursFromNow * 60 * 60 * 1000);
  d.setSeconds(0, 0);
  return d.toISOString();
}

function offsetDaysDateStr(daysFromNow: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return toLocalDateString(d);
}

export function createInitialDemoTasks(): AcademicTask[] {
  return [
    {
      id: "task-demo-1",
      code: "T-01",
      title: "Informe de operacionalización y ficha de registro",
      course: "IS-482 · Seminario de Tesis I",
      type: "informe",
      priority: "alta",
      deadline: offsetHoursISO(34),
      createdAt: offsetHoursISO(-26),
      status: "pendiente",
      plansProposedCount: 1,
      plansAcceptedCount: 1,
      sessions: [],
      subtasks: [
        {
          id: "sub-1-1",
          title: "Abrir la plantilla del informe y escribir los 4 subtítulos base",
          dueDate: offsetDaysDateStr(0),
          estimatedMinutes: 5,
          completed: false,
          isFirstStep: true,
          implementationCue: "Hoy, apenas te sientes al escritorio, abre el documento y crea solo la estructura.",
        },
        {
          id: "sub-1-2",
          title: "Completar indicadores y escalas de las dos variables principales",
          dueDate: offsetDaysDateStr(0),
          estimatedMinutes: 25,
          completed: false,
        },
        {
          id: "sub-1-3",
          title: "Redactar los campos C1–C7 de la ficha de registro temporal",
          dueDate: offsetDaysDateStr(1),
          estimatedMinutes: 30,
          completed: false,
        },
        {
          id: "sub-1-4",
          title: "Revisar coherencia con objetivos y exportar versión final PDF",
          dueDate: offsetDaysDateStr(1),
          estimatedMinutes: 15,
          completed: false,
        },
      ],
    },
    {
      id: "task-demo-2",
      code: "T-02",
      title: "Diseño de casos de uso y prototipo de pantallas",
      course: "IS-441 · Ingeniería de Software II",
      type: "proyecto",
      priority: "alta",
      deadline: offsetHoursISO(96),
      createdAt: offsetHoursISO(-52),
      startedAt: offsetHoursISO(-46),
      status: "en_progreso",
      plansProposedCount: 1,
      plansAcceptedCount: 1,
      sessions: [
        {
          id: "ses-2-1",
          startedAt: offsetHoursISO(-46),
          endedAt: offsetHoursISO(-45.75),
          durationMinutes: 15,
          subtaskId: "sub-2-1",
        },
        {
          id: "ses-2-2",
          startedAt: offsetHoursISO(-22),
          endedAt: offsetHoursISO(-21.4),
          durationMinutes: 35,
          subtaskId: "sub-2-2",
        },
      ],
      subtasks: [
        {
          id: "sub-2-1",
          title: "Listar los 6 requisitos funcionales principales en borrador",
          dueDate: offsetDaysDateStr(-2),
          estimatedMinutes: 10,
          completed: true,
          completedAt: offsetHoursISO(-45.75),
          isFirstStep: true,
          implementationCue: "Dedicar 10 min tras revisar el sílabo para listar los módulos clave.",
        },
        {
          id: "sub-2-2",
          title: "Diagramar actores y casos de uso críticos del flujo principal",
          dueDate: offsetDaysDateStr(-1),
          estimatedMinutes: 35,
          completed: true,
          completedAt: offsetHoursISO(-21.4),
        },
        {
          id: "sub-2-3",
          title: "Bocetar las 4 vistas móviles en baja fidelidad",
          dueDate: offsetDaysDateStr(1),
          estimatedMinutes: 40,
          completed: false,
        },
        {
          id: "sub-2-4",
          title: "Validar flujo de navegación y adjuntar capturas al informe",
          dueDate: offsetDaysDateStr(3),
          estimatedMinutes: 25,
          completed: false,
        },
      ],
    },
    {
      id: "task-demo-3",
      code: "T-03",
      title: "Lista de ejercicios de optimización de consultas SQL e índices",
      course: "IS-462 · Base de Datos Avanzadas",
      type: "ejercicios",
      priority: "media",
      deadline: offsetHoursISO(140),
      createdAt: offsetHoursISO(-12),
      status: "pendiente",
      plansProposedCount: 0,
      plansAcceptedCount: 0,
      sessions: [],
      subtasks: [],
    },
    {
      id: "task-demo-4",
      code: "T-04",
      title: "Exposición sobre protocolos de enrutamiento dinámico",
      course: "IS-453 · Redes de Computadoras",
      type: "exposicion",
      priority: "media",
      deadline: offsetHoursISO(-10),
      createdAt: offsetHoursISO(-120),
      startedAt: offsetHoursISO(-86),
      deliveredAt: offsetHoursISO(-14),
      status: "entregada",
      plansProposedCount: 1,
      plansAcceptedCount: 1,
      sessions: [
        {
          id: "ses-4-1",
          startedAt: offsetHoursISO(-86),
          endedAt: offsetHoursISO(-85.8),
          durationMinutes: 10,
          subtaskId: "sub-4-1",
        },
        {
          id: "ses-4-2",
          startedAt: offsetHoursISO(-60),
          endedAt: offsetHoursISO(-59.25),
          durationMinutes: 45,
          subtaskId: "sub-4-2",
        },
        {
          id: "ses-4-3",
          startedAt: offsetHoursISO(-40),
          endedAt: offsetHoursISO(-39.5),
          durationMinutes: 30,
          subtaskId: "sub-4-3",
        },
        {
          id: "ses-4-4",
          startedAt: offsetHoursISO(-20),
          endedAt: offsetHoursISO(-19.65),
          durationMinutes: 20,
          subtaskId: "sub-4-4",
        },
      ],
      subtasks: [
        {
          id: "sub-4-1",
          title: "Definir índice de 5 diapositivas y tiempo por bloque",
          dueDate: offsetDaysDateStr(-4),
          estimatedMinutes: 10,
          completed: true,
          completedAt: offsetHoursISO(-85.8),
          isFirstStep: true,
        },
        {
          id: "sub-4-2",
          title: "Sintetizar cuadro comparativo entre OSPF y RIP",
          dueDate: offsetDaysDateStr(-3),
          estimatedMinutes: 45,
          completed: true,
          completedAt: offsetHoursISO(-59.25),
        },
        {
          id: "sub-4-3",
          title: "Diseñar diapositivas limpias con esquema de topología",
          dueDate: offsetDaysDateStr(-2),
          estimatedMinutes: 30,
          completed: true,
          completedAt: offsetHoursISO(-39.5),
        },
        {
          id: "sub-4-4",
          title: "Ensayar exposición completa cronometrando 8 minutos",
          dueDate: offsetDaysDateStr(-1),
          estimatedMinutes: 20,
          completed: true,
          completedAt: offsetHoursISO(-19.65),
        },
      ],
    },
  ];
}

export function createInitialChatMessages(): ChatMessage[] {
  return [
    {
      id: "msg-welcome",
      role: "assistant",
      createdAt: new Date().toISOString(),
      content:
        "Hola. Soy tu agente de planificación académica. Puedo ayudarte a dividir tareas grandes en micropasos de 5–10 minutos, organizar tu semana según tus fechas límite o destrabarte para dar el primer paso hoy.\n\nRecuerda: propongo planes editables bajo tu supervisión, pero no redacto ni resuelvo tus entregables. ¿Qué tarea quieres encaminar primero?",
    },
  ];
}
