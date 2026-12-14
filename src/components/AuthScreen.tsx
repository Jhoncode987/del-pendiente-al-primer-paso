"use client";

import { useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  GraduationCap,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  User,
} from "lucide-react";
import {
  AuthSession,
  DEMO_ACCOUNT,
  registerLocalAccount,
  signInLocal,
  signInWithDemoAccount,
} from "@/lib/auth";

interface AuthScreenProps {
  onAuthenticated: (session: AuthSession) => void;
}

type AuthMode = "login" | "register";

export default function AuthScreen({ onAuthenticated }: AuthScreenProps) {
  const [mode, setMode] = useState<AuthMode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleModeSwitch = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === "login") {
      const result = signInLocal(email, password);
      if (result.error || !result.session) {
        setError(result.error ?? "No se pudo iniciar sesión.");
        return;
      }
      onAuthenticated(result.session);
      return;
    }

    const result = registerLocalAccount({ name, email, password });
    if (result.error || !result.session) {
      setError(result.error ?? "No se pudo crear la cuenta.");
      return;
    }
    onAuthenticated(result.session);
  };

  const handleDemoLogin = () => {
    setError(null);
    const session = signInWithDemoAccount();
    onAuthenticated(session);
  };

  return (
    <div className="flex min-h-dvh w-full items-center justify-center bg-[#eef2f6] md:py-6">
      <div className="relative mx-auto flex min-h-dvh w-full max-w-md flex-col justify-between bg-[#f8fafc] px-5 py-8 md:min-h-[calc(100dvh-3rem)] md:rounded-[30px] md:border md:border-slate-200/90 md:shadow-xl">
        {/* Encabezado académico */}
        <div>
          <div className="flex flex-col items-center text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0f2942] text-emerald-300 shadow-md">
              <GraduationCap className="h-7 w-7" />
            </div>
            <h1 className="mt-4 text-xl font-bold tracking-tight text-[#0f2942]">
              Del pendiente al primer paso
            </h1>
            <p className="mt-1 max-w-xs text-xs leading-relaxed text-slate-500">
              Planificación e inicio anticipado de tareas académicas con Agente de IA · EPIS UNSCH
            </p>
          </div>

          {/* Tarjeta principal de Login / Registro */}
          <div className="mt-6 rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs">
            {/* Pestañas Iniciar sesión / Crear cuenta */}
            <div className="grid grid-cols-2 rounded-2xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => handleModeSwitch("login")}
                className={`rounded-xl py-2 text-xs font-semibold transition ${
                  mode === "login"
                    ? "bg-white text-[#0f2942] shadow-2xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                Iniciar sesión
              </button>
              <button
                type="button"
                onClick={() => handleModeSwitch("register")}
                className={`rounded-xl py-2 text-xs font-semibold transition ${
                  mode === "register"
                    ? "bg-white text-[#0f2942] shadow-2xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                Crear cuenta
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              {mode === "register" && (
                <div>
                  <label
                    htmlFor="auth-name"
                    className="mb-1 block text-xs font-semibold text-slate-700"
                  >
                    Nombre del estudiante
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="auth-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ej. Jhon Sosa"
                      autoComplete="name"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="mb-1 block text-xs font-semibold text-slate-700"
                >
                  Correo institucional
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="auth-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="estudiante@unsch.edu.pe"
                    autoComplete="email"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="mb-1 block text-xs font-semibold text-slate-700"
                >
                  Contraseña
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="auth-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === "register" ? "Mínimo 6 caracteres" : "••••••••"}
                    autoComplete={mode === "register" ? "new-password" : "current-password"}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {error && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-800">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#0f2942] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#163a5f] active:scale-[0.99]"
              >
                <span>{mode === "login" ? "Iniciar sesión" : "Crear cuenta e ingresar"}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            {/* Separador y acceso rápido demo en 1 clic */}
            <div className="my-4 flex items-center gap-3">
              <div className="h-px flex-1 bg-slate-200" />
              <span className="text-[11px] font-medium text-slate-400">Acceso rápido</span>
              <div className="h-px flex-1 bg-slate-200" />
            </div>

            <button
              type="button"
              onClick={handleDemoLogin}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-100 active:scale-[0.99]"
            >
              <Sparkles className="h-4 w-4 text-emerald-600" />
              Ingresar con cuenta demo
            </button>

            <p className="mt-2.5 text-center text-[11px] text-slate-500">
              Demo: <code className="rounded bg-slate-100 px-1 py-0.5 text-slate-700">{DEMO_ACCOUNT.email}</code> ·{" "}
              <code className="rounded bg-slate-100 px-1 py-0.5 text-slate-700">{DEMO_ACCOUNT.password}</code>
            </p>
          </div>
        </div>

        {/* Pie de privacidad local */}
        <div className="mt-6 flex items-start gap-2 rounded-2xl border border-slate-200/70 bg-white/80 p-3 text-[11px] text-slate-600">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <p>
            Sesión y registros almacenados localmente en tu dispositivo (sin base de datos externa),
            alineados con la minimización de datos (Ley N.° 29733 y D.S. N.° 016-2024-JUS).
          </p>
        </div>
      </div>
    </div>
  );
}
