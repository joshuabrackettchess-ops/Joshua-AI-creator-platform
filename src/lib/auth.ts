import { cookies } from "next/headers";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { sql } from "./db";
import { hashPassword, hashToken, verifyPassword } from "./password";

export const SESSION_COOKIE = "store_ops_session";

export type SessionUser = {
  id: number;
  company_id: number;
  name: string;
  email: string;
  role: string;
};

function sessionSecret() {
  const configured = process.env.SESSION_SECRET?.trim();
  if (configured) return configured;
  if (process.env.NODE_ENV !== "production") return "business-os-dev-session";
  return "business-os-demo-session";
}

function signPayload(payload: string) {
  return createHmac("sha256", sessionSecret()).update(payload).digest("base64url");
}

function encodeSession(email: string) {
  const payload = Buffer.from(
    JSON.stringify({
      email: email.toLowerCase(),
      exp: Date.now() + 1000 * 60 * 60 * 24 * 14,
    }),
  ).toString("base64url");
  return `v1.${payload}.${signPayload(payload)}`;
}

function readSignedEmail(token: string): string | null {
  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== "v1") return null;
  const [, payload, signature] = parts;
  const expected = signPayload(payload);
  const left = Buffer.from(signature);
  const right = Buffer.from(expected);
  if (left.length !== right.length || !timingSafeEqual(left, right)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      email?: string;
      exp?: number;
    };
    if (!parsed.email || !parsed.exp || parsed.exp < Date.now()) return null;
    return parsed.email;
  } catch {
    return null;
  }
}

async function userByEmail(email: string): Promise<SessionUser | null> {
  const rows = await sql<SessionUser>(
    `select id, company_id, name, email, role
     from users
     where lower(email) = lower($1) and active = true
     order by id
     limit 1`,
    [email],
  );
  return rows[0] ?? null;
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const signedEmail = readSignedEmail(token);
  if (signedEmail) return userByEmail(signedEmail);

  const rows = await sql<SessionUser>(
    `select u.id, u.company_id, u.name, u.email, u.role
     from sessions s
     join users u on u.id = s.user_id
     where s.token_hash = $1
       and s.expires_at > now()
       and u.active = true`,
    [hashToken(token)],
  );
  return rows[0] ?? null;
}

export async function login(email: string, password: string): Promise<SessionUser> {
  const users = await sql<SessionUser & { password_hash: string }>(
    `select id, company_id, name, email, role, password_hash
     from users
     where lower(email) = lower($1) and active = true
     order by id
     limit 1`,
    [email],
  );
  const user = users[0];
  if (!user || !verifyPassword(password, user.password_hash)) {
    throw new Error("Email or password is incorrect.");
  }
  const token = randomBytes(24).toString("hex");
  await sql(
    `insert into sessions (user_id, token_hash, expires_at)
     values ($1, $2, now() + interval '14 days')`,
    [user.id, hashToken(token)],
  );
  const store = await cookies();
  store.set(SESSION_COOKIE, encodeSession(user.email), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
  });
  return {
    id: user.id,
    company_id: user.company_id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

export async function logout(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token && !token.startsWith("v1.")) {
    await sql("delete from sessions where token_hash = $1", [hashToken(token)]);
  }
  store.delete(SESSION_COOKIE);
}

export async function createOwnerAccount(input: {
  companyId: number;
  name: string;
  email: string;
  password: string;
}): Promise<SessionUser> {
  const rows = await sql<SessionUser>(
    `insert into users (company_id, name, email, password_hash, role)
     values ($1, $2, $3, $4, 'owner')
     returning id, company_id, name, email, role`,
    [input.companyId, input.name, input.email, hashPassword(input.password)],
  );
  await sql(
    `insert into employees (company_id, user_id, name, role, email)
     values ($1, $2, $3, 'owner', $4)`,
    [input.companyId, rows[0].id, input.name, input.email],
  );
  return rows[0];
}

export function canManageSettings(role: string): boolean {
  return role === "owner" || role === "administrator" || role === "manager";
}
