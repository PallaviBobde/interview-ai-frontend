import { NextResponse } from "next/server";

export function jsonError(
  message: string,
  status = 500,
  details: string | null = null,
) {
  const safeDetails =
    process.env.NODE_ENV !== "production" ? details : null;

  return NextResponse.json(
    {
      error: message,
      details: safeDetails,
    },
    { status },
  );
}

export function jsonOk<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}
