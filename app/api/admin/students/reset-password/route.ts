import { NextRequest, NextResponse } from "next/server";
import { getAdminAuth, getAdminDb, verifyAdminRequest } from "@/lib/firebaseAdmin";

export async function POST(req: NextRequest) {
  try {
    await verifyAdminRequest(req.headers.get("authorization"));

    const body = await req.json().catch(() => ({}));
    const studentId = typeof body?.studentId === "string" ? body.studentId.trim() : "";
    const newPassword = typeof body?.newPassword === "string" ? body.newPassword : "";
    const requestId = typeof body?.requestId === "string" ? body.requestId.trim() : "";

    if (!studentId) {
      return NextResponse.json({ error: "Missing studentId." }, { status: 400 });
    }
    if (newPassword.length < 6) {
      return NextResponse.json(
        { error: "New password must be at least 6 characters." },
        { status: 400 }
      );
    }

    await getAdminAuth().updateUser(studentId, { password: newPassword });

    if (requestId) {
      await getAdminDb().collection("passwordResetRequests").doc(requestId).update({
        status: "resolved",
        resolvedAction: "password_reset",
        resolvedAt: Date.now(),
      });
    }

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    console.error("Admin reset password error:", err);
    const message =
      err instanceof Error ? err.message : "Failed to reset student password.";
    const status = message.includes("Unauthorized") || message.includes("Missing authorization") ? 401 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
