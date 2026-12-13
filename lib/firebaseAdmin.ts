import crypto from "crypto";

interface ServiceAccountCreds {
  projectId: string;
  clientEmail: string;
  privateKey: string;
}

let cachedToken: { token: string; expiresAt: number } | null = null;

function getServiceAccount(): ServiceAccountCreds {
  const rawKey = (process.env.FIREBASE_SERVICE_ACCOUNT_KEY || "").trim();
  const rawPrivateKey = (process.env.FIREBASE_PRIVATE_KEY || "").trim();
  const envClientEmail = (process.env.FIREBASE_CLIENT_EMAIL || "").trim();
  const envProjectId = (
    process.env.FIREBASE_PROJECT_ID ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
    ""
  ).trim();

  if (rawKey.startsWith("{")) {
    const parsed = JSON.parse(rawKey) as {
      project_id?: string;
      client_email?: string;
      private_key?: string;
    };
    const projectId = (parsed.project_id || envProjectId).trim();
    const clientEmail = (parsed.client_email || envClientEmail).trim();
    const privateKey = (parsed.private_key || "").replace(/\\n/g, "\n");
    if (!projectId || !clientEmail || !privateKey) {
      throw new Error(
        "Service Account JSON is missing project_id, client_email, or private_key."
      );
    }
    return { projectId, clientEmail, privateKey };
  }

  const pemCandidate = (rawPrivateKey || rawKey)
    .replace(/^["']|["']$/g, "")
    .replace(/\\n/g, "\n");

  if (pemCandidate.includes("BEGIN PRIVATE KEY")) {
    if (!envClientEmail || !envProjectId) {
      throw new Error(
        "FIREBASE_CLIENT_EMAIL and NEXT_PUBLIC_FIREBASE_PROJECT_ID must be set when using a PEM private key."
      );
    }
    return {
      projectId: envProjectId,
      clientEmail: envClientEmail,
      privateKey: pemCandidate,
    };
  }

  throw new Error(
    "Firebase Admin credentials are missing. Set FIREBASE_SERVICE_ACCOUNT_KEY (and FIREBASE_CLIENT_EMAIL if using a PEM key)."
  );
}

function base64Url(input: string | Buffer): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

async function getGoogleAccessToken(): Promise<{
  accessToken: string;
  projectId: string;
}> {
  const creds = getServiceAccount();
  const now = Math.floor(Date.now() / 1000);

  if (cachedToken && cachedToken.expiresAt > now + 60) {
    return { accessToken: cachedToken.token, projectId: creds.projectId };
  }

  const header = base64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = base64Url(
    JSON.stringify({
      iss: creds.clientEmail,
      scope:
        "https://www.googleapis.com/auth/cloud-platform https://www.googleapis.com/auth/identitytoolkit",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    })
  );

  const signInput = `${header}.${claim}`;
  const signer = crypto.createSign("RSA-SHA256");
  signer.update(signInput);
  const signature = base64Url(signer.sign(creds.privateKey));
  const jwt = `${signInput}.${signature}`;

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: jwt,
    }),
  });

  const tokenData = await tokenRes.json();
  if (!tokenRes.ok || !tokenData.access_token) {
    throw new Error(
      tokenData.error_description ||
        tokenData.error ||
        "Failed to obtain Google OAuth2 access token."
    );
  }

  cachedToken = {
    token: tokenData.access_token,
    expiresAt: now + (tokenData.expires_in || 3600),
  };

  return { accessToken: cachedToken.token, projectId: creds.projectId };
}

/**
 * Verifies a Firebase ID token via Identity Toolkit and returns uid/email.
 */
export async function verifyFirebaseIdToken(
  authHeader: string | null
): Promise<{ uid: string; email?: string }> {
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new Error("Missing authorization token.");
  }
  const idToken = authHeader.slice("Bearer ".length).trim();
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!apiKey) {
    throw new Error("NEXT_PUBLIC_FIREBASE_API_KEY is not configured.");
  }

  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(
      apiKey
    )}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }),
    }
  );
  const data = await res.json();
  if (!res.ok || !Array.isArray(data.users) || data.users.length === 0) {
    throw new Error(
      data?.error?.message || "Invalid or expired authentication token."
    );
  }
  const user = data.users[0] as { localId: string; email?: string };
  return { uid: user.localId, email: user.email };
}

/**
 * Verifies the caller's Firebase ID token and ensures they are the configured admin.
 */
export async function verifyAdminRequest(authHeader: string | null) {
  const decoded = await verifyFirebaseIdToken(authHeader);
  const adminEmail = process.env.NEXT_PUBLIC_ADMIN_EMAIL?.toLowerCase();

  if (!adminEmail || decoded.email?.toLowerCase() !== adminEmail) {
    throw new Error("Unauthorized: Admin privileges required.");
  }
  return decoded;
}

/**
 * Updates a Firebase Auth user's password via Identity Toolkit Admin API.
 */
export async function updateAuthUserPassword(
  uid: string,
  password: string
): Promise<void> {
  const { accessToken, projectId } = await getGoogleAccessToken();
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/projects/${encodeURIComponent(
      projectId
    )}/accounts:update`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ localId: uid, password }),
    }
  );
  const data = await res.json();
  if (!res.ok) {
    throw new Error(
      data?.error?.message || "Failed to update Firebase Auth password."
    );
  }
}

/**
 * Deletes a Firebase Auth user via Identity Toolkit Admin API (ignores USER_NOT_FOUND).
 */
export async function deleteAuthUser(uid: string): Promise<void> {
  const { accessToken, projectId } = await getGoogleAccessToken();
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/projects/${encodeURIComponent(
      projectId
    )}/accounts:delete`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ localId: uid }),
    }
  );
  const data = await res.json();
  if (!res.ok) {
    const msg = String(data?.error?.message || "");
    if (!msg.includes("USER_NOT_FOUND")) {
      throw new Error(msg || "Failed to delete Firebase Auth user.");
    }
  }
}

async function runFirestoreQuery(
  collectionId: string,
  filters: Array<{ field: string; value: string }>
): Promise<string[]> {
  const { accessToken, projectId } = await getGoogleAccessToken();
  const structuredQuery = {
    from: [{ collectionId }],
    where:
      filters.length === 1
        ? {
            fieldFilter: {
              field: { fieldPath: filters[0].field },
              op: "EQUAL",
              value: { stringValue: filters[0].value },
            },
          }
        : {
            compositeFilter: {
              op: "AND",
              filters: filters.map((f) => ({
                fieldFilter: {
                  field: { fieldPath: f.field },
                  op: "EQUAL",
                  value: { stringValue: f.value },
                },
              })),
            },
          },
  };

  const res = await fetch(
    `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      projectId
    )}/databases/(default)/documents:runQuery`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ structuredQuery }),
    }
  );

  const rows = (await res.json()) as Array<{ document?: { name: string } }>;
  if (!res.ok) {
    throw new Error("Failed to query Firestore documents.");
  }
  return rows
    .filter((r) => Boolean(r.document?.name))
    .map((r) => r.document!.name.split("/").pop()!);
}

export async function deleteStudentDocument(
  studentId: string,
  batchId?: string,
  groupId?: string
): Promise<void> {
  const { accessToken, projectId } = await getGoogleAccessToken();
  const baseUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    projectId
  )}/databases/(default)/documents/students`;

  const docIds = new Set<string>([studentId]);
  if (batchId && groupId) {
    const matching = await runFirestoreQuery("students", [
      { field: "batchId", value: batchId },
      { field: "groupId", value: groupId },
    ]);
    matching.forEach((id) => docIds.add(id));
  }

  await Promise.all(
    Array.from(docIds).map((id) =>
      fetch(`${baseUrl}/${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${accessToken}` },
      })
    )
  );
}

export async function resolvePendingResetRequests(params: {
  studentId: string;
  resolvedAction: "password_reset" | "reallocated";
  requestId?: string;
  batchId?: string;
  groupId?: string;
}): Promise<void> {
  const { accessToken, projectId } = await getGoogleAccessToken();
  const baseUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    projectId
  )}/databases/(default)/documents/passwordResetRequests`;

  const ids = new Set<string>();
  if (params.requestId) ids.add(params.requestId);

  const byStudent = await runFirestoreQuery("passwordResetRequests", [
    { field: "studentId", value: params.studentId },
    { field: "status", value: "pending" },
  ]);
  byStudent.forEach((id) => ids.add(id));

  if (params.batchId && params.groupId) {
    const byGroup = await runFirestoreQuery("passwordResetRequests", [
      { field: "batchId", value: params.batchId },
      { field: "groupId", value: params.groupId },
      { field: "status", value: "pending" },
    ]);
    byGroup.forEach((id) => ids.add(id));
  }

  const now = String(Date.now());
  await Promise.all(
    Array.from(ids).map((id) =>
      fetch(
        `${baseUrl}/${encodeURIComponent(
          id
        )}?updateMask.fieldPaths=status&updateMask.fieldPaths=resolvedAction&updateMask.fieldPaths=resolvedAt`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({
            fields: {
              status: { stringValue: "resolved" },
              resolvedAction: { stringValue: params.resolvedAction },
              resolvedAt: { integerValue: now },
            },
          }),
        }
      )
    )
  );
}
