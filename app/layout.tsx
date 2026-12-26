import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ENGLR — English learning workspace",
  description: "A focused English learning workspace for listening and reading practice.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
