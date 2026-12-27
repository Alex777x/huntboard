import * as React from "react";
import { RecruiterSidebar } from "@/components/layout/RecruiterSidebar";
import { Header } from "@/components/layout/Header";

export default function RecruiterLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-[#fafafa] dark:bg-[#141415] text-[#171717] dark:text-[#ededed]">
      <RecruiterSidebar />

      <div className="flex flex-1 flex-col min-w-0">
        <Header />
        <main className="flex-1 w-full max-w-[1520px] mx-auto p-6 md:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
