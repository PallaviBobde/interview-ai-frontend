import { jsonError, jsonOk } from "@/lib/http";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q");

    if (!q || q.length < 3) {
      return jsonOk([]);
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

    if (!res.ok) {
      return jsonError("Location search failed", 502);
    }

    const data = await res.json();
    return jsonOk(data);
  } catch (err: any) {
    console.error("Location search error:", err);
    return jsonError("Internal server error", 500, err.message);
  }
}
