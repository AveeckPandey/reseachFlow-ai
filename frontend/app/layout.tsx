import type { Metadata } from "next";
import type { ReactNode } from "react";


import LayoutContent from "@/components/LayoutContent";

import "./globals.css";

export const metadata: Metadata = {
  title: "ResearchFlow AI",
  description: "Plan, research, verify, and draft long-form reports with an AI research workflow.",
};

type RootLayoutProps = {
  children: ReactNode;
};

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="en">
      <body>
  
          <LayoutContent>{children}</LayoutContent>

      </body>
    </html>
  );
}
