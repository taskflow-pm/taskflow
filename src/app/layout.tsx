import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "sonner";
import { SessionProvider } from "next-auth/react";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "TaskFlow — Project Management",
  description: "A powerful project management tool with Kanban boards, team collaboration, and notifications.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} antialiased`}>
        <SessionProvider>
          {children}
          <Toaster
            position="bottom-right"
            richColors
            theme="dark"
            toastOptions={{
              style: {
                background: "oklch(0.17 0.005 285)",
                border: "1px solid oklch(0.25 0.01 285)",
                color: "oklch(0.97 0.005 285)",
              },
            }}
          />
        </SessionProvider>
      </body>
    </html>
  );
}
