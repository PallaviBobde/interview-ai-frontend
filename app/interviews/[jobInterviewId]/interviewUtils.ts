export const isDesktopDevice = () => {
  if (typeof window === "undefined") return true;

  const isSmallScreen = window.innerWidth < 1024; // tablets + mobiles
  const isTouchDevice =
    "ontouchstart" in window || navigator.maxTouchPoints > 0;

  return !isSmallScreen && !isTouchDevice;
};

export const getSpeechRecognition = (): typeof SpeechRecognition | null =>
  typeof window !== "undefined"
    ? window.SpeechRecognition || (window as any).webkitSpeechRecognition
    : null;
