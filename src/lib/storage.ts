import { AcademicTask, ChatMessage } from "@/types/academic";
import { createInitialChatMessages, createInitialDemoTasks } from "@/lib/seedData";

const TASKS_STORAGE_KEY = "dpapp_tasks_v1";
const CHAT_STORAGE_KEY = "dpapp_chat_v1";

export function loadTasksFromStorage(): AcademicTask[] {
  if (typeof window === "undefined") return createInitialDemoTasks();
  try {
    const raw = window.localStorage.getItem(TASKS_STORAGE_KEY);
    if (!raw) {
      const seeded = createInitialDemoTasks();
      window.localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed as AcademicTask[];
    }
  } catch {
    // Fallback to demo tasks if localStorage is corrupted
  }
  return createInitialDemoTasks();
}

export function saveTasksToStorage(tasks: AcademicTask[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(tasks));
  } catch {
    // Ignore quota errors silently
  }
}

export function loadChatFromStorage(): ChatMessage[] {
  if (typeof window === "undefined") return createInitialChatMessages();
  try {
    const raw = window.localStorage.getItem(CHAT_STORAGE_KEY);
    if (!raw) {
      const seeded = createInitialChatMessages();
      window.localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed as ChatMessage[];
    }
  } catch {
    // Fallback to initial chat
  }
  return createInitialChatMessages();
}

export function saveChatToStorage(messages: ChatMessage[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(messages));
  } catch {
    // Ignore quota errors silently
  }
}

export function resetAllDemoStorage(): {
  tasks: AcademicTask[];
  messages: ChatMessage[];
} {
  const tasks = createInitialDemoTasks();
  const messages = createInitialChatMessages();
  saveTasksToStorage(tasks);
  saveChatToStorage(messages);
  return { tasks, messages };
}
