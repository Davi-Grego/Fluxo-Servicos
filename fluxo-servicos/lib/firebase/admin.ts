import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

export function getAdminAuth() {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  if (!projectId) throw new Error("FIREBASE_PROJECT_ID ausente");

  const privateKey = process.env.FIREBASE_PRIVATE_KEY;
  const app = getApps()[0] ?? initializeApp({
    projectId,
    ...(privateKey ? {
      credential: cert({
        projectId,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: privateKey.replace(/\\n/g, "\n"),
      }),
    } : {}),
  });

  return getAuth(app);
}
