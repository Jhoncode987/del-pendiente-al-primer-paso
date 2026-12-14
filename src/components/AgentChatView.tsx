"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Bot,
  ChevronDown,
  ChevronUp,
  Loader2,
  Send,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { ChatMessage } from "@/types/academic";

interface AgentChatViewProps {
  messages: ChatMessage[];
  isSending: boolean;
  apiConfigured: boolean | null;
  onSendMessage: (content: string) => void;
  onClearChat: () => void;
}

const QUICK_PROMPTS = [
  "¿Por dónde empiezo hoy en 5 minutos?",
  "Organiza mi semana según mis plazos",
  "Me cuesta arrancar mi tarea más urgente",
  "Revisa mi avance y qué priorizar antes de las últimas 24 h",
];

export default function AgentChatView({
  messages,
  isSending,
  apiConfigured,
  onSendMessage,
  onClearChat,
}: AgentChatViewProps) {
  const [input, setInput] = useState("");
  const [showRules, setShowRules] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, isSending]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isSending) return;
    setInput("");
    onSendMessage(trimmed);
  };

  return (
    <div className="flex h-[calc(100dvh-11.2rem)] flex-col md:h-[calc(100dvh-13.5rem)]">
      {/* Cabecera de transparencia del agente */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-3 shadow-2xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0f2942] text-emerald-300">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h2 className="text-sm font-bold text-[#0f2942]">Agente de Planificación</h2>
                <span
                  className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    apiConfigured === false
                      ? "bg-amber-100 text-amber-800"
                      : "bg-emerald-100 text-emerald-800"
                  }`}
                >
                  {apiConfigured === false ? "Sin API key" : "Gemini 3.5 Flash-Lite"}
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Con contexto anonimizado de tus tareas actuales
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClearChat}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            title="Reiniciar conversación"
            aria-label="Reiniciar conversación"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>

        {/* Acordeón de las 4 reglas invariables (Anexo C / Ley 31814) */}
        <button
          type="button"
          onClick={() => setShowRules((v) => !v)}
          className="mt-2.5 flex w-full items-center justify-between rounded-xl bg-slate-50 px-3 py-1.5 text-[11px] font-medium text-slate-600 hover:bg-slate-100"
        >
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            Reglas éticas del agente (Ley N.° 31814 · Anexo C)
          </span>
          {showRules ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
        </button>

        {showRules && (
          <ul className="mt-2 space-y-1 rounded-xl bg-slate-50 p-2.5 text-[11px] text-slate-600">
            <li>• <strong>R1:</strong> Propone 3–6 pasos con un primer paso ejecutable hoy (5–10 min).</li>
            <li>• <strong>R2:</strong> No redacta textos, ni resuelve ejercicios ni genera entregables.</li>
            <li>• <strong>R3:</strong> Toda propuesta requiere tu confirmación o edición manual.</li>
            <li>• <strong>R4:</strong> Tono neutro, breve y objetivo; sin datos personales enviados.</li>
          </ul>
        )}
      </div>

      {/* Aviso si falta GEMINI_API_KEY */}
      {apiConfigured === false && (
        <div className="mt-2.5 flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <div>
            <p className="font-semibold">Falta configurar GEMINI_API_KEY</p>
            <p className="mt-0.5 text-[11px] text-amber-800">
              Crea un archivo <code className="rounded bg-amber-100 px-1">.env.local</code> con{" "}
              <code className="rounded bg-amber-100 px-1">GEMINI_API_KEY=...</code> (o configúrala
              en Vercel) para recibir respuestas reales de Gemini.
            </p>
          </div>
        </div>
      )}

      {/* Historial de mensajes */}
      <div className="mt-3 flex-1 space-y-3 overflow-y-auto pr-1">
        {messages.map((msg) => {
          const isUser = msg.role === "user";
          return (
            <div
              key={msg.id}
              className={`flex ${isUser ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap shadow-2xs ${
                  isUser
                    ? "rounded-br-md bg-[#0f2942] text-white"
                    : msg.isError
                      ? "rounded-bl-md border border-rose-200 bg-rose-50 text-rose-800"
                      : "rounded-bl-md border border-slate-200/80 bg-white text-slate-800"
                }`}
              >
                {msg.content}
              </div>
            </div>
          );
        })}

        {isSending && (
          <div className="flex justify-start">
            <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-md border border-slate-200/80 bg-white px-3.5 py-2.5 text-xs text-slate-500">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-600" />
              Analizando tus plazos y proponiendo pasos...
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Sugerencias rápidas */}
      <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1.5">
        {QUICK_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={isSending}
            onClick={() => onSendMessage(prompt)}
            className="shrink-0 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-medium text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-900 disabled:opacity-50"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Caja de envío */}
      <form onSubmit={handleSubmit} className="mt-1.5 flex items-center gap-2 pb-1">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Pregúntale cómo empezar o planificar..."
          disabled={isSending}
          className="flex-1 rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 shadow-2xs focus:border-emerald-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={isSending || !input.trim()}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-2xs transition hover:bg-emerald-700 disabled:opacity-40"
          aria-label="Enviar mensaje"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
