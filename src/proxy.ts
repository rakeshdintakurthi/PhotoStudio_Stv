import { NextResponse, type NextRequest } from "next/server";
import { getClientIp, getPageLimiter } from "@/lib/ratelimit";

export async function proxy(request: NextRequest) {
  const limiter = getPageLimiter();
  if (!limiter) {
    return NextResponse.next();
  }

  const ip = getClientIp(request.headers);
  const { success, reset } = await limiter.limit(ip);

  if (!success) {
    return new NextResponse("Too Many Requests", {
      status: 429,
      headers: {
        "Content-Type": "text/plain",
        "Retry-After": String(Math.max(1, Math.ceil((reset - Date.now()) / 1000))),
      },
    });
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/gallery", "/gallery/:path*", "/admin", "/admin/:path*"],
};
