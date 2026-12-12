import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getAdminAuth } from "@/lib/firebaseAdmin";

export async function POST(req: NextRequest) {
  try {
    const secret = process.env.HELPDECK_IDENTITY_SECRET;
    if (!secret) {
      return NextResponse.json(
        { error: "HELPDECK_IDENTITY_SECRET is not configured." },
        { status: 500 }
      );
    }

    const body = await req.json().catch(() => ({}));
    let identifier =
      (typeof body?.userId === "string" && body.userId.trim()) ||
      (typeof body?.email === "string" && body.email.trim()) ||
      "";

    // Prefer verified Firebase ID token when available
    const authHeader = req.headers.get("authorization");
    if (authHeader?.startsWith("Bearer ")) {
      try {
        const token = authHeader.slice("Bearer ".length).trim();
        const decoded = await getAdminAuth().verifyIdToken(token);
        identifier = decoded.uid || decoded.email || identifier;
      } catch {
        // If Firebase Admin is not configured yet, fall back to body identifier
      }
    }

    if (!identifier) {
      return NextResponse.json(
        { error: "Missing userId or email." },
        { status: 400 }
      );
    }

    const userHash = crypto
      .createHmac("sha256", secret)
      .update(identifier)
      .digest("hex");

    return NextResponse.json({ userHash });
  } catch (err: unknown) {
    console.error("HelpDeck identity hash error:", err);
    return NextResponse.json(
      { error: "Failed to generate identity hash." },
      { status: 500 }
    );
  }
}
