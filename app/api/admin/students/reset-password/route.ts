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

    const adminDb = getAdminDb();
    const resolvedPayload = {
      status: "resolved",
      resolvedAction: "password_reset",
      resolvedAt: Date.now(),
    };

    if (requestId) {
      await adminDb
        .collection("passwordResetRequests")
        .doc(requestId)
        .update(resolvedPayload);
    }

    // Also resolve any other pending requests for this studentId so they can reapply later
    const pendingSnap = await adminDb
      .collection("passwordResetRequests")
      .where("studentId", "==", studentId)
      .where("status", "==", "pending")
      .get();

    if (!pendingSnap.empty) {
      const batchWrite = adminDb.batch();
      pendingSnap.docs.forEach((docSnap) => {
        if (docSnap.id !== requestId) {
          batchWrite.update(docSnap.ref, resolvedPayload);
        }
      });
      await batchWrite.commit();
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
