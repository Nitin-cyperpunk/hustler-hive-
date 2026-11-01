import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "Hustlers Hive — Admin Dashboard",
  description: "Organizer dashboard for Hustlers Hive community management.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-screen bg-brand-bg text-brand-text antialiased">
        {children}
        <Toaster
          theme="dark"
          position="bottom-right"
          toastOptions={{
            style: {
              background: "#121C2C",
              border: "1px solid #1E293B",
              color: "#F8FAFC",
            },
          }}
          richColors
          closeButton
        />
      </body>
    </html>
  );
}
