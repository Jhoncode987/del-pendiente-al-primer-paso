import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Del pendiente al primer paso",
  description:
    "Aplicación móvil PWA con agente de inteligencia artificial para apoyar la planificación y el inicio anticipado de tareas académicas universitarias.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Primer Paso",
  },
  icons: {
    icon: "/icon-192.svg",
    apple: "/icon-192.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#0f2942",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className="antialiased bg-[#eef2f6] text-slate-900 selection:bg-emerald-100 selection:text-emerald-950">
        {children}
      </body>
    </html>
  );
}
