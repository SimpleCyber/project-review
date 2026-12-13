import { NextRequest, NextResponse } from "next/server";
import {
  deleteAuthUser,
  deleteStudentDocument,
  resolvePendingResetRequests,
  verifyAdminRequest,
} from "@/lib/firebaseAdmin";

export async function POST(req: NextRequest) {
  try {
    await verifyAdminRequest(req.headers.get("authorization"));

    const body = await req.json().catch(() => ({}));
    const studentId =
      typeof body?.studentId === "string" ? body.studentId.trim() : "";
    const batchId =
      typeof body?.batchId === "string" ? body.batchId.trim() : "";
    const groupId =
      typeof body?.groupId === "string" ? body.groupId.trim() : "";
    const requestId =
      typeof body?.requestId === "string" ? body.requestId.trim() : "";

    if (!studentId) {
      return NextResponse.json({ error: "Missing studentId." }, { status: 400 });
    }

    await deleteAuthUser(studentId);
    await deleteStudentDocument(
      studentId,
      batchId || undefined,
      groupId || undefined
    );
    await resolvePendingResetRequests({
      studentId,
      resolvedAction: "reallocated",
      requestId: requestId || undefined,
      batchId: batchId || undefined,
      groupId: groupId || undefined,
    });

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    console.error("Admin delete group error:", err);
    const message =
      err instanceof Error ? err.message : "Failed to delete registered group.";
    const status =
      message.includes("Unauthorized") ||
      message.includes("Missing authorization")
        ? 401
        : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
