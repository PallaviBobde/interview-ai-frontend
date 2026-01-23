"use client";

import Image from "next/image";

export default function InterviewShell({
  stage,
  children,
}: {
  stage: "permission" | "instructions" | "interview" | "finalizing";
  children: React.ReactNode;
}) {
  const steps = ["permission", "instructions", "interview"];
  const current = steps.indexOf(stage);

  return (
    <div className="relative w-full h-screen bg-gray-50 flex flex-col">

      {/* HEADER */}
      <header className="h-14 flex items-center justify-between px-6 bg-white border-b border-gray-100 shrink-0">
        
        {/* LOGO + BRAND */}
        <div className="flex items-center gap-3">
          <Image
            src="/talenhirelogo.png"   // put logo in /public
            alt="TalenHire"
            width={120}
            height={24}
            priority
          />
        </div>

        {/* PROGRESS */}
        <div className="hidden sm:flex items-center gap-2">
          {steps.map((_, i) => (
            <span
              key={i}
              className={`h-2 w-2 rounded-full ${
                i <= current ? "bg-[#39b7fb]" : "bg-gray-300"
              }`}
            />
          ))}
        </div>
      </header>

      {/* STAGE CONTENT */}
      <main className="relative flex-1 overflow-hidden">
        {children}
      </main>
    </div>
  );
}
