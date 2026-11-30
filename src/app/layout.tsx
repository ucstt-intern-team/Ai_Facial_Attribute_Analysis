import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DeepFaces · Workspace",
  description: "A simple workspace for managing users and tasks.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
