import { NextResponse } from "next/server";

export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q");

  if (!q || q.length < 3) {
    return NextResponse.json([]);
  }

  const res = await fetch(
    `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
      q
    )}&addressdetails=1&limit=5`,
    {
      headers: {
        // REQUIRED by Nominatim
        "User-Agent": "YourAppName/1.0 (contact@yourdomain.com)",
      },
    }
  );

  const data = await res.json();
  return NextResponse.json(data);
}
