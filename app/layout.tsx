import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import { PlanProvider } from "@/providers/plan-provider";
import { BottomNav } from "@/components/ui/bottom-nav";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "성경 통독 트래커",
  description: "소그룹과 함께하는 성경 통독",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" className={`${geistSans.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-gray-50 font-[family-name:var(--font-geist-sans)]">
        <PlanProvider>
          <main className="flex-1 max-w-md mx-auto w-full pb-20 px-4 pt-6">
            {children}
          </main>
          <BottomNav />
        </PlanProvider>
      </body>
    </html>
  );
}
