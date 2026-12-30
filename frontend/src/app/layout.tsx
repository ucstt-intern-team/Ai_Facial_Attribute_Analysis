import type { Metadata } from "next";
import { ThemeProvider } from "@/components/theme-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: "SSRS · Smart Student Registration System",
  description: "University student enrollment, face services, notices, and account access.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/facebridge-logo1.jpg" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem={false}
          storageKey="deepfaces-theme"
        >
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
