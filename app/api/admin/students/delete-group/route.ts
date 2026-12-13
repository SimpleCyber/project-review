import { NextRequest, NextResponse } from "next/server";
import { getAdminAuth, getAdminDb, verifyAdminRequest } from "@/lib/firebaseAdmin";

export async function POST(req: NextRequest) {
  try {
    await verifyAdminRequest(req.headers.get("authorization"));

    const body = await req.json().catch(() => ({}));
    const studentId = typeof body?.studentId === "string" ? body.studentId.trim() : "";
    const batchId = typeof body?.batchId === "string" ? body.batchId.trim() : "";
    const groupId = typeof body?.groupId === "string" ? body.groupId.trim() : "";
    const requestId = typeof body?.requestId === "string" ? body.requestId.trim() : "";

    if (!studentId) {
      return NextResponse.json({ error: "Missing studentId." }, { status: 400 });
    }

    const adminAuth = getAdminAuth();
    const adminDb = getAdminDb();

    // 1. Delete Firebase Auth user (ignore if already removed)
    try {
      await adminAuth.deleteUser(studentId);
    } catch (authErr: unknown) {
      const code = (authErr as { code?: string })?.code;
      if (code !== "auth/user-not-found") {
        throw authErr;
      }
    }

    // 2. Delete Firestore student document(s) so the group slot becomes unregistered
    await adminDb.collection("students").doc(studentId).delete();
    if (batchId && groupId) {
      const matchingStudents = await adminDb
        .collection("students")
        .where("batchId", "==", batchId)
        .where("groupId", "==", groupId)
        .get();
      if (!matchingStudents.empty) {
        const cleanupBatch = adminDb.batch();
        matchingStudents.docs.forEach((d) => cleanupBatch.delete(d.ref));
        await cleanupBatch.commit();
      }
    }

    // 3. Mark any matching pending reset request(s) as resolved
    const resolvedPayload = {
      status: "resolved",
      resolvedAction: "reallocated",
      resolvedAt: Date.now(),
    };

    if (requestId) {
      await adminDb
        .collection("passwordResetRequests")
        .doc(requestId)
        .update(resolvedPayload);
    }

    const pendingByStudent = await adminDb
      .collection("passwordResetRequests")
      .where("studentId", "==", studentId)
      .where("status", "==", "pending")
      .get();

    const pendingByGroup =
      batchId && groupId
        ? await adminDb
            .collection("passwordResetRequests")
            .where("batchId", "==", batchId)
            .where("groupId", "==", groupId)
            .where("status", "==", "pending")
            .get()
        : null;

    const toResolve = new Map<string, FirebaseFirestore.DocumentReference>();
    pendingByStudent.docs.forEach((d) => {
      if (d.id !== requestId) toResolve.set(d.id, d.ref);
    });
    pendingByGroup?.docs.forEach((d) => {
      if (d.id !== requestId) toResolve.set(d.id, d.ref);
    });

    if (toResolve.size > 0) {
      const batchWrite = adminDb.batch();
      toResolve.forEach((ref) => batchWrite.update(ref, resolvedPayload));
      await batchWrite.commit();
    }

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    console.error("Admin delete group error:", err);
    const message =
      err instanceof Error ? err.message : "Failed to delete registered group.";
    const status = message.includes("Unauthorized") || message.includes("Missing authorization") ? 401 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
