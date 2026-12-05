// Proxy to the certification screening service (the Cer-Eval FastAPI backend).
//
// That service has no user accounts of its own, so every request is first checked against the HAL
// staff session: only the roles that may use AI Evaluation get through.
import { NextResponse } from "next/server";

const SERVICE = process.env.CER_BACKEND_URL || "http://127.0.0.1:8000";
const BACKEND = process.env.BACKEND_URL || "http://127.0.0.1:8000";
const ROLES = new Set(["ADMIN", "OUTSOURCING"]);
const AREAS = new Set(["health", "evaluations", "reviews"]);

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

async function staffUser(request) {
  const token = request.cookies.get("hal_staff_at")?.value;
  if (!token) return null;
  const res = await fetch(`${BACKEND}/api/internal/auth/me/`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" }).catch(() => null);
  return res?.ok ? res.json() : null;
}

async function handle(request, { params }) {
  const { path } = await params;
  if (!AREAS.has(path[0]) || path.some((part) => part === "." || part === ".." || /[\\/]/.test(part))) return refuse("Not found.", 404);
  const method = request.method;
  if (method !== "GET" && !sameOrigin(request)) return refuse("Cross-site request refused.", 403);

  const user = await staffUser(request);
  if (!user) return refuse("Sign in to the HAL staff portal again.", 401);
  if (!ROLES.has(user.role)) return refuse("Your role cannot use certification screening.", 403);

  const headers = { Accept: "application/json" };
  for (const name of ["content-type", "x-reviewer-token"]) {
    const value = request.headers.get(name);
    if (value) headers[name] = value;
  }
  const url = `${SERVICE}/api/${path.map(encodeURIComponent).join("/")}${new URL(request.url).search}`;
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
  return new NextResponse(upstream.status === 204 ? null : upstream.body, { status: upstream.status, headers: out });
}

export { handle as GET, handle as POST };
