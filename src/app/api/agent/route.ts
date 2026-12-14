import { NextRequest, NextResponse } from "next/server";
import { MinimizedTaskContext, TaskPriority, TaskType } from "@/types/academic";

const GEMINI_MODEL = "gemini-3.5-flash-lite";
const GEMINI_ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

const BASE_SYSTEM_PROMPT = `Eres el agente de inteligencia artificial de la aplicación universitaria "Del pendiente al primer paso", diseñada para combatir la procrastinación académica mediante autorregulación del aprendizaje (Zimmerman) e intenciones de implementación (Gollwitzer).

Debes cumplir ESTRICTAMENTE estas 4 reglas invariables (Anexo C y Ley N.° 31814):
1. DESCOMPOSICIÓN INCREMENTAL: Divide tareas académicas grandes en 3 a 6 micropasos concretos y realistas distribuidos antes de la fecha límite. El PRIMER paso SIEMPRE debe ser de muy baja fricción (5 a 10 minutos) y ejecutable hoy mismo para romper la inercia de inicio.
2. NO SUSTITUCIÓN ACADÉMICA (REGLA CRÍTICA): NUNCA redactes textos, informes, ensayos, marcos teóricos, resúmenes entregables, código fuente de solución, respuestas de ejercicios ni contenido de diapositivas por el estudiante. Si el usuario te pide que hagas, escribas o resuelvas su tarea, declina con claridad y respeto explicando que tu rol es solo organizar el plan, y proponle inmediatamente un primer micropaso de 5 minutos que él mismo pueda hacer ahora.
3. SUPERVISIÓN HUMANA OBLIGATORIA: Presenta tus planes y fechas como propuestas editables que el estudiante debe revisar, ajustar o confirmar manualmente.
4. TONO NEUTRO, BREVE Y MOTIVADOR SIN EXAGERACIÓN: Responde en español claro, conciso, práctico y objetivo. Evita sermones, juicios valorativos sobre el desempeño y roles terapéuticos o clínicos.`;

interface DecomposePayload {
  mode: "decompose";
  task: {
    title: string;
    course: string;
    type: TaskType;
    priority: TaskPriority;
    deadline: string;
  };
  todayDate: string; // YYYY-MM-DD
}

interface ChatPayload {
  mode: "chat";
  messages: Array<{ role: "user" | "assistant"; content: string }>;
  tasksContext: MinimizedTaskContext[];
  todayDate: string;
}

type AgentPayload = DecomposePayload | ChatPayload;

interface RawGeminiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
  }>;
  error?: {
    code?: number;
    message?: string;
    status?: string;
  };
}

interface RawDecomposedStep {
  title?: unknown;
  dueDate?: unknown;
  estimatedMinutes?: unknown;
  isFirstStep?: unknown;
  implementationCue?: unknown;
}

interface RawDecomposeOutput {
  rationale?: unknown;
  steps?: RawDecomposedStep[];
}

function getApiKey(): string | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === "tu_clave_aqui") {
    return null;
  }
  return key;
}

function clampDateBetween(candidate: string, minDate: string, maxDate: string): string {
  const isoPattern = /^\d{4}-\d{2}-\d{2}$/;
  if (!isoPattern.test(candidate)) return minDate;
  if (candidate < minDate) return minDate;
  if (candidate > maxDate) return maxDate;
  return candidate;
}

export async function GET() {
  return NextResponse.json({
    configured: Boolean(getApiKey()),
    model: GEMINI_MODEL,
  });
}

export async function POST(request: NextRequest) {
  const apiKey = getApiKey();
  if (!apiKey) {
    return NextResponse.json(
      {
        code: "MISSING_API_KEY",
        error:
          "Falta configurar la variable de entorno GEMINI_API_KEY. Agrégala en .env.local (local) o en Environment Variables de Vercel y reinicia.",
      },
      { status: 503 }
    );
  }

  let body: AgentPayload;
  try {
    body = (await request.json()) as AgentPayload;
  } catch {
    return NextResponse.json(
      { code: "INVALID_JSON", error: "Solicitud inválida: se esperaba JSON." },
      { status: 400 }
    );
  }

  try {
    if (body.mode === "decompose") {
      return await handleDecompose(apiKey, body);
    }
    if (body.mode === "chat") {
      return await handleChat(apiKey, body);
    }
    return NextResponse.json(
      { code: "INVALID_MODE", error: "Modo no soportado. Usa 'decompose' o 'chat'." },
      { status: 400 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error inesperado al consultar Gemini.";
    return NextResponse.json(
      { code: "AGENT_INTERNAL_ERROR", error: message },
      { status: 500 }
    );
  }
}

async function callGemini(
  apiKey: string,
  payload: Record<string, unknown>
): Promise<{ text: string } | { errorResponse: NextResponse }> {
  const response = await fetch(GEMINI_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify(payload),
  });

  const data = (await response.json().catch(() => ({}))) as RawGeminiResponse;

  if (!response.ok) {
    const status = response.status;
    const apiMessage = data.error?.message ?? "No se pudo obtener respuesta de Gemini.";

    if (status === 401 || status === 403) {
      return {
        errorResponse: NextResponse.json(
          {
            code: "INVALID_API_KEY",
            error:
              "La clave GEMINI_API_KEY fue rechazada por Google AI. Verifica que sea válida y tenga habilitada la API de Gemini.",
          },
          { status: 401 }
        ),
      };
    }

    if (status === 429) {
      return {
        errorResponse: NextResponse.json(
          {
            code: "RATE_LIMIT",
            error:
              "Se alcanzó el límite temporal de solicitudes de Gemini. Espera unos segundos e intenta nuevamente.",
          },
          { status: 429 }
        ),
      };
    }

    return {
      errorResponse: NextResponse.json(
        { code: "GEMINI_API_ERROR", error: `Error de Gemini (${status}): ${apiMessage}` },
        { status: 502 }
      ),
    };
  }

  const text =
    data.candidates?.[0]?.content?.parts
      ?.map((p) => p.text ?? "")
      .join("")
      .trim() ?? "";

  if (!text) {
    return {
      errorResponse: NextResponse.json(
        {
          code: "EMPTY_RESPONSE",
          error: "El agente devolvió una respuesta vacía. Intenta reformular o reintentar.",
        },
        { status: 502 }
      ),
    };
  }

  return { text };
}

async function handleDecompose(apiKey: string, body: DecomposePayload) {
  const { task, todayDate } = body;
  if (!task?.title || !task?.deadline) {
    return NextResponse.json(
      { code: "MISSING_FIELDS", error: "Se requiere título y fecha límite de la tarea." },
      { status: 400 }
    );
  }

  const deadlineDateOnly = task.deadline.slice(0, 10);
  const safeMaxDate = deadlineDateOnly >= todayDate ? deadlineDateOnly : todayDate;

  // Minimización de datos: solo campos genéricos, sin datos personales ni de terceros
  const prompt = `Genera una propuesta de plan en micropasos para la siguiente tarea académica (datos minimizados):
- Título genérico: ${task.title}
- Curso: ${task.course || "Asignatura universitaria"}
- Tipo de entregable: ${task.type}
- Prioridad: ${task.priority}
- Fecha actual: ${todayDate}
- Fecha límite oficial: ${task.deadline} (fecha tope sugerida: ${safeMaxDate})

Devuelve ÚNICAMENTE un objeto JSON válido con esta estructura exacta:
{
  "rationale": "Frase breve (máx. 180 caracteres) explicando la estrategia de inicio anticipado sin sustituir la ejecución del estudiante.",
  "steps": [
    {
      "title": "Acción concreta y breve (máx. 95 caracteres)",
      "dueDate": "YYYY-MM-DD entre ${todayDate} y ${safeMaxDate}",
      "estimatedMinutes": 5,
      "isFirstStep": true,
      "implementationCue": "Intención de implementación corta (cuándo y cómo empezar hoy en 5-10 min)"
    }
  ]
}

Requisitos obligatorios:
- Entre 3 y 6 pasos ordenados cronológicamente.
- El paso 1 DEBE tener "isFirstStep": true, "dueDate": "${todayDate}", "estimatedMinutes" entre 5 y 10, y una acción de mínima fricción para romper la procrastinación hoy mismo.
- Los demás pasos tienen "isFirstStep": false y "estimatedMinutes" entre 15 y 60.
- Procura distribuir el grueso del esfuerzo ANTES de las últimas 24 horas previas al plazo cuando el margen lo permita.
- No incluyas texto fuera del JSON ni markdown.`;

  const geminiResult = await callGemini(apiKey, {
    systemInstruction: {
      parts: [{ text: BASE_SYSTEM_PROMPT }],
    },
    contents: [
      {
        role: "user",
        parts: [{ text: prompt }],
      },
    ],
    generationConfig: {
      temperature: 0.35,
      responseMimeType: "application/json",
    },
  });

  if ("errorResponse" in geminiResult) {
    return geminiResult.errorResponse;
  }

  let parsed: RawDecomposeOutput;
  try {
    const cleaned = geminiResult.text
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();
    parsed = JSON.parse(cleaned) as RawDecomposeOutput;
  } catch {
    return NextResponse.json(
      {
        code: "PARSE_ERROR",
        error: "No se pudo interpretar el plan estructurado del agente. Intenta generar nuevamente.",
      },
      { status: 502 }
    );
  }

  const rawSteps = Array.isArray(parsed.steps) ? parsed.steps.slice(0, 6) : [];
  if (rawSteps.length === 0) {
    return NextResponse.json(
      {
        code: "NO_STEPS",
        error: "El agente no devolvió pasos válidos. Intenta describir brevemente la tarea y reintentar.",
      },
      { status: 502 }
    );
  }

  const steps = rawSteps.map((s, idx) => {
    const rawMins = typeof s.estimatedMinutes === "number" ? Math.round(s.estimatedMinutes) : idx === 0 ? 5 : 25;
    const estimatedMinutes = idx === 0 ? Math.min(10, Math.max(5, rawMins)) : Math.min(90, Math.max(10, rawMins));
    const dueDate =
      idx === 0
        ? todayDate
        : clampDateBetween(typeof s.dueDate === "string" ? s.dueDate : todayDate, todayDate, safeMaxDate);

    return {
      id: `step-${Date.now()}-${idx}`,
      title:
        typeof s.title === "string" && s.title.trim().length > 0
          ? s.title.trim().slice(0, 120)
          : `Paso ${idx + 1} de la tarea`,
      dueDate,
      estimatedMinutes,
      completed: false,
      isFirstStep: idx === 0,
      implementationCue:
        idx === 0 && typeof s.implementationCue === "string" && s.implementationCue.trim()
          ? s.implementationCue.trim().slice(0, 180)
          : undefined,
    };
  });

  const rationale =
    typeof parsed.rationale === "string" && parsed.rationale.trim()
      ? parsed.rationale.trim().slice(0, 220)
      : "Plan propuesto para iniciar hoy en pocos minutos y distribuir el trabajo antes del último día. Revisa y confirma antes de activarlo.";

  return NextResponse.json({
    rationale,
    steps,
  });
}

async function handleChat(apiKey: string, body: ChatPayload) {
  const messages = Array.isArray(body.messages) ? body.messages.slice(-10) : [];
  if (messages.length === 0) {
    return NextResponse.json(
      { code: "EMPTY_MESSAGES", error: "Escribe un mensaje para consultar al agente." },
      { status: 400 }
    );
  }

  const tasksSummary =
    Array.isArray(body.tasksContext) && body.tasksContext.length > 0
      ? body.tasksContext
          .map(
            (t) =>
              `- [${t.code}] "${t.title}" (${t.course}, tipo: ${t.type}, prioridad: ${t.priority}, estado: ${t.status}, plazo: ${t.deadline.slice(0, 16)}, iniciada: ${t.started ? "sí" : "no"}, pasos: ${t.completedSteps}/${t.confirmedSteps}${t.nextStepTitle ? `, siguiente paso: "${t.nextStepTitle}"` : ""})`
          )
          .join("\n")
      : "El estudiante aún no tiene tareas registradas.";

  const contextualSystemInstruction = `${BASE_SYSTEM_PROMPT}

Fecha actual: ${body.todayDate}
Contexto resumido y anonimizado de tareas actuales del estudiante (solo metadatos genéricos):
${tasksSummary}

Directrices de respuesta en chat:
- Sé concreto y breve (máximo 140 palabras o 3-5 viñetas cortas, salvo que el usuario pida organizar toda su semana).
- Prioriza siempre sugerir un primer paso ejecutable de 5 a 10 minutos cuando detectes bloqueo o procrastinación.
- Recuerda la Regla 2: si el usuario te pide redactar, resolver o generar el entregable, recházalo con neutralidad y ofrece un micropaso para que él comience.`;

  const contents = messages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content.slice(0, 1500) }],
  }));

  const geminiResult = await callGemini(apiKey, {
    systemInstruction: {
      parts: [{ text: contextualSystemInstruction }],
    },
    contents,
    generationConfig: {
      temperature: 0.45,
      maxOutputTokens: 600,
    },
  });

  if ("errorResponse" in geminiResult) {
    return geminiResult.errorResponse;
  }

  return NextResponse.json({
    reply: geminiResult.text,
  });
}
