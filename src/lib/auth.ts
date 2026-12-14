export interface LocalAccount {
  id: string;
  name: string;
  email: string;
  password: string;
  createdAt: string;
}

export interface AuthSession {
  userId: string;
  name: string;
  email: string;
  isDemo: boolean;
  loggedInAt: string;
}

const ACCOUNTS_KEY = "dpapp_accounts_v1";
const SESSION_KEY = "dpapp_session_v1";

export const DEMO_ACCOUNT: LocalAccount = {
  id: "demo-student-unsch",
  name: "Estudiante UNSCH",
  email: "estudiante@unsch.edu.pe",
  password: "demo2026",
  createdAt: "2026-11-02T08:00:00.000Z",
};

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function loadLocalAccounts(): LocalAccount[] {
  if (typeof window === "undefined") return [DEMO_ACCOUNT];
  try {
    const raw = window.localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) {
      const initial = [DEMO_ACCOUNT];
      window.localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const accounts = parsed as LocalAccount[];
      const hasDemo = accounts.some(
        (a) => normalizeEmail(a.email) === DEMO_ACCOUNT.email
      );
      if (!hasDemo) {
        const merged = [DEMO_ACCOUNT, ...accounts];
        window.localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(merged));
        return merged;
      }
      return accounts;
    }
  } catch {
    // Fallback to demo account
  }
  return [DEMO_ACCOUNT];
}

function saveLocalAccounts(accounts: LocalAccount[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadActiveSession(): AuthSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    if (parsed && parsed.email && parsed.name) {
      return parsed;
    }
  } catch {
    // Invalid session JSON
  }
  return null;
}

function persistSession(session: AuthSession): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // Ignore quota errors
  }
}

export function clearActiveSession(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore errors
  }
}

export function signInLocal(
  email: string,
  password: string
): { session?: AuthSession; error?: string } {
  const cleanEmail = normalizeEmail(email);
  const accounts = loadLocalAccounts();
  const match = accounts.find((a) => normalizeEmail(a.email) === cleanEmail);

  if (!match) {
    return { error: "No encontramos una cuenta registrada con ese correo." };
  }
  if (match.password !== password) {
    return { error: "Contraseña incorrecta. Verifica tus datos o usa la cuenta demo." };
  }

  const session: AuthSession = {
    userId: match.id,
    name: match.name,
    email: match.email,
    isDemo: normalizeEmail(match.email) === DEMO_ACCOUNT.email,
    loggedInAt: new Date().toISOString(),
  };
  persistSession(session);
  return { session };
}

export function registerLocalAccount(input: {
  name: string;
  email: string;
  password: string;
}): { session?: AuthSession; error?: string } {
  const cleanName = input.name.trim();
  const cleanEmail = normalizeEmail(input.email);
  const cleanPassword = input.password;

  if (cleanName.length < 2) {
    return { error: "Ingresa tu nombre completo o cómo deseas que te saludemos." };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { error: "Ingresa un correo electrónico institucional válido." };
  }
  if (cleanPassword.length < 6) {
    return { error: "La contraseña debe tener al menos 6 caracteres." };
  }

  const accounts = loadLocalAccounts();
  if (accounts.some((a) => normalizeEmail(a.email) === cleanEmail)) {
    return { error: "Ya existe una cuenta registrada con ese correo. Inicia sesión." };
  }

  const newAccount: LocalAccount = {
    id: `user-${Date.now()}`,
    name: cleanName,
    email: cleanEmail,
    password: cleanPassword,
    createdAt: new Date().toISOString(),
  };
  saveLocalAccounts([...accounts, newAccount]);

  const session: AuthSession = {
    userId: newAccount.id,
    name: newAccount.name,
    email: newAccount.email,
    isDemo: false,
    loggedInAt: new Date().toISOString(),
  };
  persistSession(session);
  return { session };
}

export function signInWithDemoAccount(): AuthSession {
  loadLocalAccounts();
  const session: AuthSession = {
    userId: DEMO_ACCOUNT.id,
    name: DEMO_ACCOUNT.name,
    email: DEMO_ACCOUNT.email,
    isDemo: true,
    loggedInAt: new Date().toISOString(),
  };
  persistSession(session);
  return session;
}
