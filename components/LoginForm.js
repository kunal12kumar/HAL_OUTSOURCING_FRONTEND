"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { PhotoCredit, Tricolor } from "@/components/Brand";
import { Alert, Button, Field, Input } from "@/components/ui";
import { staff, vendor } from "@/lib/api";

export default function LoginForm({ portal }) {
  const router = useRouter();
  const isVendor = portal === "vendor";
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await (isVendor ? vendor : staff)("auth/login/", { method: "POST", body: { username, password } });
      router.replace(isVendor ? (res.user.must_change_password ? "/vendor/change-password" : "/vendor") : "/staff");
    } catch (err) {
      setError(err.status === 429 ? "Too many attempts. Wait a minute and try again." : err.message);
      setBusy(false);
    }
  }

  return (
    <div
      className={`relative flex min-h-screen flex-col bg-brand-900 bg-cover bg-center ${isVendor ? "theme-vendor" : ""}`}
      // The photo sits over a plain gradient, so the page still reads well if the image is missing.
      style={{ backgroundImage: "url(/tejas.jpg), linear-gradient(160deg, var(--brand-700), var(--brand-900))" }}
    >
      <div className="absolute inset-0 bg-gradient-to-r from-slate-950/85 via-slate-950/55 to-slate-950/20" aria-hidden="true" />
      <Tricolor />
      <main className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center gap-10 px-4 py-10 lg:flex-row lg:justify-between">
        <div className="max-w-xl text-center text-white lg:text-left">
          <p className="text-base text-slate-200">Hindustan Aeronautics Limited</p>
          <h1 className="mt-1 text-4xl font-semibold">Tejas Division</h1>
          <p className="mt-1 text-lg text-slate-100">{isVendor ? "Vendor portal" : "Outsourcing workflow"}</p>
        </div>
        <div className="w-full max-w-sm">
          <form onSubmit={submit} className="space-y-4 rounded-lg border border-slate-300 bg-white p-6">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Sign in</h2>
              <p className="mt-1 text-sm text-slate-500">{isVendor ? "Use the login HAL issued to your company." : "Use your HAL account."}</p>
            </div>
            <Field label="Username" htmlFor="username">
              <Input id="username" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} required autoFocus />
            </Field>
            <Field label="Password" htmlFor="password">
              <Input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </Field>
            {error && <Alert>{error}</Alert>}
            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? "Signing in..." : "Sign in"}
            </Button>
          </form>
          {isVendor && (
            <p className="mt-4 text-center text-xs text-slate-200">
              Access is issued by HAL after your tender is approved. Contact the Outsourcing Department if you have not received a login.
            </p>
          )}
        </div>
      </main>
      <PhotoCredit className="relative px-4 pb-3 text-right text-slate-300" />
    </div>
  );
}
