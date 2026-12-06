// Proxy to the certification screening service (the Cer-Eval FastAPI backend).
//
// That service has no user accounts of its own, so every request is first checked against the HAL
// staff session: only the roles that may use AI Evaluation get through.
import { createHmac } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

const SERVICE = process.env.CER_BACKEND_URL || "http://127.0.0.1:8000";
const BACKEND = process.env.BACKEND_URL || "http://127.0.0.1:8000";
const ROLES = new Set(["ADMIN", "OUTSOURCING"]);
const AREAS = new Set(["health", "evaluations", "reviews"]);
const SECRET_FILE = process.env.CER_SECRET_FILE || path.join(/*turbopackIgnore: true*/ process.cwd(), "..", ".cer-reviewer-token");

// The service asks for a reviewer token on approvals. Staff never see one: it is derived here from the signed-in
// user's name, so the service's audit log records who approved. start-certification-service.sh derives the same value.
async function approvalToken(username) {
  const secret = await readFile(SECRET_FILE, "utf8").catch(() => "");
  return secret.trim() ? createHmac("sha256", secret.trim()).update(username).digest("hex") : null;
}

function refuse(detail, status) {
  return NextResponse.json({ detail }, { status });
}

function sameOrigin(request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === request.headers.get("host");
  } catch {
    return false;
  }
}

async function me(token) {
  const res = await fetch(`${BACKEND}/api/internal/auth/me/`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" }).catch(() => null);
  return res?.ok ? res.json() : null;
}

// Same behaviour as the portal proxy: when the short-lived access cookie has run out, use the refresh cookie.
async function staffSession(request) {
  const access = request.cookies.get("hal_staff_at")?.value;
  const user = access ? await me(access) : null;
  if (user) return { user };
  const refresh = request.cookies.get("hal_staff_rt")?.value;
  if (!refresh) return {};
  const res = await fetch(`${BACKEND}/api/internal/auth/refresh/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh }),
    cache: "no-store",
  }).catch(() => null);
  if (!res?.ok) return {};
  const renewed = (await res.json()).access;
  return { user: await me(renewed), renewed };
}

async function handle(request, { params }) {
  const { path: parts } = await params;
  if (!AREAS.has(parts[0]) || parts.some((part) => part === "." || part === ".." || /[\\/]/.test(part))) return refuse("Not found.", 404);
  const method = request.method;
  if (method !== "GET" && !sameOrigin(request)) return refuse("Cross-site request refused.", 403);

  const { user, renewed } = await staffSession(request);
  if (!user) return refuse("Sign in to the HAL staff portal again.", 401);
  if (!ROLES.has(user.role)) return refuse("Your role cannot use certification screening.", 403);

  const headers = { Accept: "application/json" };
  const contentType = request.headers.get("content-type");
  if (contentType) headers["content-type"] = contentType;
  if (method !== "GET") {
    const token = await approvalToken(user.username);
    if (token) headers["x-reviewer-token"] = token;
  }
  const url = `${SERVICE}/api/${parts.map(encodeURIComponent).join("/")}${new URL(request.url).search}`;
  let upstream;
  try {
    upstream = await fetch(url, { method, headers, body: method === "GET" ? undefined : await request.arrayBuffer(), cache: "no-store", redirect: "manual" });
  } catch {
    return refuse("The certification screening service is not running.", 502);
  }
  const out = new Headers({ "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
  for (const name of ["content-type", "content-disposition"]) {
    const value = upstream.headers.get(name);
    if (value) out.set(name, value);
  }
  if (upstream.status === 401 && method !== "GET") {
    return refuse("The screening service does not know this user as a reviewer yet. Restart the certification service and try again.", 403);
  }
  const response = new NextResponse(upstream.status === 204 ? null : upstream.body, { status: upstream.status, headers: out });
  if (renewed) response.cookies.set("hal_staff_at", renewed, { httpOnly: true, sameSite: "strict", secure: process.env.COOKIE_SECURE === "true", path: "/", maxAge: 60 * 30 });
  return response;
}

export { handle as GET, handle as POST };
