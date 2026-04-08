import { NextResponse } from "next/server";

export async function POST(request) {
  try {
    const payload = await request.json();

    console.log("📊 Permission denial event:", {
      event: payload?.event || "permission_denied",
      method: payload?.method || "unknown",
      timestamp: payload?.timestamp || new Date().toISOString(),
      user_agent: (payload?.user_agent || "").substring(0, 200),
      ip: request.headers.get("x-forwarded-for") || "unknown",
    });

    // TODO: hook into analytics DB/service if needed

    return NextResponse.json({
      success: true,
      message: "Permission denial logged",
    });
  } catch (error) {
    console.error("❌ Error logging permission denial:", error);
    return NextResponse.json(
      { success: false, error: "Failed to log permission denial" },
      { status: 500 }
    );
  }
}
