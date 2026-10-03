import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";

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
    "A real-time collaborative article editor — write together with live cursors, presence, comments and mentions.",
};

export const viewport: Viewport = {
  themeColor: "#0c0d0e",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${jetBrainsMono.variable} h-full`}>
      <body className="bg-void text-mist text-ui flex min-h-full flex-col font-sans antialiased">
        {children}
      </body>
    </html>
  );
}
