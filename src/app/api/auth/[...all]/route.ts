import { getAuth } from "@/server/auth/auth";

export const runtime = "nodejs";

async function handler(request: Request) {
  try {
    const response = await getAuth().handler(request);
    const headers = new Headers(response.headers);
    headers.set("Cache-Control", "private, no-store");
    headers.set("Referrer-Policy", "no-referrer");
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  } catch {
    console.error(
      "Authentication request failed. Check server configuration and database connectivity.",
    );
    return Response.json(
      {
        code: "AUTH_UNAVAILABLE",
        message: "Sign-in is temporarily unavailable. Please try again later.",
      },
      {
        status: 503,
        headers: { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" },
      },
    );
  }
}

export { handler as GET, handler as POST };
