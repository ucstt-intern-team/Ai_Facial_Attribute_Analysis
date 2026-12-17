import type { Metadata } from "next";
import { ThemeProvider } from "@/components/theme-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: "FaceBridge",
  description: "A shared workspace for user management and face analysis tools.",
  icons: { icon: "/facebridge-logo1.jpeg" },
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
