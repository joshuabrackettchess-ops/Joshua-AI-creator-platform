import { cookies } from "next/headers";
import { randomBytes } from "node:crypto";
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

export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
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
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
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
  if (token) {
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
