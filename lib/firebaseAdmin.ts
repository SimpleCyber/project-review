import { cert, getApps, initializeApp, App } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

let adminApp: App | null = null;

function getAdminApp(): App {
  if (adminApp) return adminApp;
  const existing = getApps();
  if (existing.length > 0) {
    adminApp = existing[0];
    return adminApp;
  }

  const rawKey = (process.env.FIREBASE_SERVICE_ACCOUNT_KEY || "").trim();
  const rawPrivateKey = (process.env.FIREBASE_PRIVATE_KEY || "").trim();
  const clientEmail = (process.env.FIREBASE_CLIENT_EMAIL || "").trim();
  const projectId = (
    process.env.FIREBASE_PROJECT_ID ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
    ""
  ).trim();

  // Case 1: Full Service Account JSON in FIREBASE_SERVICE_ACCOUNT_KEY
  if (rawKey.startsWith("{")) {
    const serviceAccount = JSON.parse(rawKey);
    adminApp = initializeApp({
      credential: cert(serviceAccount),
    });
    return adminApp;
  }

  // Case 2: PEM private key provided in FIREBASE_PRIVATE_KEY or FIREBASE_SERVICE_ACCOUNT_KEY
  const pemCandidate = (rawPrivateKey || rawKey)
    .replace(/^["']|["']$/g, "")
    .replace(/\\n/g, "\n");

  if (pemCandidate.includes("BEGIN PRIVATE KEY")) {
    if (!clientEmail || !projectId) {
      throw new Error(
        "FIREBASE_CLIENT_EMAIL (and NEXT_PUBLIC_FIREBASE_PROJECT_ID) must be set in .env when using a PEM private key, OR paste the entire Service Account JSON object ({...}) into FIREBASE_SERVICE_ACCOUNT_KEY."
      );
    }
    adminApp = initializeApp({
      credential: cert({
        projectId,
        clientEmail,
        privateKey: pemCandidate,
      }),
    });
    return adminApp;
  }

  throw new Error(
    "Firebase Admin credentials are missing or invalid. Paste the full Service Account JSON into FIREBASE_SERVICE_ACCOUNT_KEY, or set FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY in .env."
  );
}

export function getAdminAuth() {
  return getAuth(getAdminApp());
}

export function getAdminDb() {
  return getFirestore(getAdminApp());
}

/**
 * Verifies the caller's Firebase ID token and ensures they are the configured admin.
 */
export async function verifyAdminRequest(authHeader: string | null) {
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new Error("Missing authorization token.");
  }
  const token = authHeader.slice("Bearer ".length).trim();
  const decoded = await getAdminAuth().verifyIdToken(token);
  const adminEmail = process.env.NEXT_PUBLIC_ADMIN_EMAIL?.toLowerCase();

  if (!adminEmail || decoded.email?.toLowerCase() !== adminEmail) {
    throw new Error("Unauthorized: Admin privileges required.");
  }
  return decoded;
}
