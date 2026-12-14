# Del pendiente al primer paso (PWA)

Prototipo web móvil (PWA) con agente de inteligencia artificial para apoyar la planificación y el inicio anticipado de tareas académicas universitarias (EPIS - UNSCH, 2026).

## Requisitos
- Node.js 20+
- Clave de API de Google Gemini (`GEMINI_API_KEY`)

## Ejecución local
```bash
npm install
cp .env.example .env.local
# Edita .env.local y coloca tu GEMINI_API_KEY real
npm run dev
```
Abre `http://localhost:3000`.

## Despliegue en Vercel
1. Importa la carpeta `app-proyecto-personal` en Vercel (Framework Preset: **Next.js**).
2. En **Settings → Environment Variables**, agrega:
   - `GEMINI_API_KEY` = tu clave de Google AI Studio.
3. Despliega el proyecto.
