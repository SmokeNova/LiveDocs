import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";

import { MaintenanceWatcher } from "@/modules/maintenance/components/maintenance-watcher";

import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const jetBrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "LiveDocs",
    template: "%s · LiveDocs",
  },
  description:
    "A shared editor for articles and long-form writing, where the people you invite write with you in real time.",
};

export const viewport: Viewport = {
  themeColor: "#070809",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${jetBrainsMono.variable} h-full`}>
      <body className="bg-void text-mist text-ui flex min-h-full flex-col font-sans antialiased">
        {children}
        <MaintenanceWatcher />
      </body>
    </html>
  );
}
