import crypto from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";

const SESSION_COOKIE_NAME = "coapsi_session";
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 horas

export interface SessionPayload {
  sub: string;
  email: string;
  fullName: string;
  licenseNumber: string | null;
  role: "PSYCHOLOGIST" | "ADMIN";
  exp: number;
}

function getAuthSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (secret && secret.length >= 16) {
    return secret;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("AUTH_SECRET debe estar configurado en producción.");
  }
  return "coapsi-dev-secret-change-in-production";
}

function signToken(payload: SessionPayload): string {
  const data = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const signature = crypto
    .createHmac("sha256", getAuthSecret())
    .update(data)
    .digest("base64url");
  return `${data}.${signature}`;
}

function verifyToken(token: string): SessionPayload | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [data, signature] = parts;
  const expectedSig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(data)
    .digest("base64url");

  const sigBuf = Buffer.from(signature);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(data, "base64url").toString("utf8")
    ) as SessionPayload;
    if (!parsed.sub || !parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function createSessionCookie(user: {
  id: string;
  email: string;
  fullName: string;
  licenseNumber: string | null;
  role: "PSYCHOLOGIST" | "ADMIN";
}) {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const token = signToken({
    sub: user.id,
    email: user.email,
    fullName: user.fullName,
    licenseNumber: user.licenseNumber,
    role: user.role,
    exp,
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getSessionPsychologist(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyToken(token);
}

/**
 * Verifica la sesión en servidor y confirma que el profesional siga activo en PostgreSQL.
 * Garantiza aislamiento estricto: cualquier consulta posterior debe filtrar por `user.id`.
 */
export async function requirePsychologist() {
  const session = await getSessionPsychologist();
  if (!session) {
    redirect("/login");
  }

  const user = await db.psychologist.findUnique({
    where: { id: session.sub },
    select: {
      id: true,
      email: true,
      titlePrefix: true,
      firstName: true,
      lastName: true,
      fullName: true,
      licenseNumber: true,
      role: true,
      isActive: true,
    },
  });

  if (!user || !user.isActive) {
    redirect("/login");
  }

  return user;
}
