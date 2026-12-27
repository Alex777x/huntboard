import * as React from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { Header } from "@/components/layout/Header";
import { BottomNav } from "@/components/layout/BottomNav";

export default function SeekerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-[#fafafa] dark:bg-[#141415] text-[#171717] dark:text-[#ededed]">
      <Sidebar />

      <div className="flex flex-1 flex-col min-w-0">
        <Header />
        <main className="flex-1 w-full max-w-[1520px] mx-auto p-6 md:p-8 pb-24 md:pb-8">
          {children}
        </main>
      </div>

      <BottomNav />
    </div>
  );
}
