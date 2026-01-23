"use client";

type InterviewHeaderProps = {
  stage: "permission" | "instructions" | "interview" | "finalizing";
};

export default function InterviewHeader({ stage }: InterviewHeaderProps) {
  return (
    <header
      className="absolute top-0 left-0 right-0 z-30
      flex items-center justify-between
      px-6 py-4
      pointer-events-none"
    >
      {/* BRAND */}
      {/* <div
        className={`transition-opacity ${
          stage === "interview" ? "opacity-60" : "opacity-100"
        }`}
      >
        <Image
          src="/talenhirelogo.png"
          alt="TalenHire"
          width={120}
          height={28}
          priority
        />
      </div> */}

      {/* RIGHT SLOT (future use) */}
      {/* <div className="text-xs text-gray-400 hidden sm:block">
        Secure interview session
      </div> */}
    </header>
  );
}
