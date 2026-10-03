import { getAuth } from "@/server/auth/auth";

export const runtime = "nodejs";

async function handler(request: Request) {
  try {
    return await getAuth().handler(request);
  } catch {
    console.error(
      "Authentication request failed. Check server configuration and database connectivity.",
    );
    return Response.json(
      {
        code: "AUTH_UNAVAILABLE",
        message: "Sign-in is temporarily unavailable. Please try again later.",
      },
      { status: 503 },
    );
  }
}

export { handler as GET, handler as POST };
