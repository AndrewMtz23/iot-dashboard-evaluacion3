import "./globals.css";
import { AppearanceProvider } from "@/components/appearance-provider";
import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Sistema de Monitoreo IoT",
  description: "Monitoreo en tiempo real de dispositivos IoT con MQTT, actualizaciones OTA y análisis de telemetría",
  keywords: ["IoT", "MQTT", "OTA", "monitoreo", "tiempo real", "ESP32"],
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html 
      lang="es" 
      suppressHydrationWarning 
      className={`${inter.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen font-sans">
        <AppearanceProvider>
          {children}
        </AppearanceProvider>
      </body>
    </html>
  );
}