import Link from "next/link";
import { PhotoCredit, Tricolor } from "@/components/Brand";

const PORTALS = [
  { href: "/staff/login", title: "HAL staff sign in", text: "Departments, committees, inspection, gate and finishing teams.", theme: "" },
  { href: "/vendor/login", title: "Vendor sign in", text: "For vendors holding an approved order. Login is issued by HAL.", theme: "theme-vendor" },
];

export default function Landing() {
  return (
    <div className="tejas-banner flex min-h-screen flex-col text-white">
      <Tricolor />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 py-12">
        <p className="text-base text-slate-200">Hindustan Aeronautics Limited</p>
        <h1 className="mt-1 text-4xl font-semibold">Tejas Division</h1>
        <p className="mt-1 text-lg text-slate-100">Outsourcing management system</p>
        <div className="mt-8 max-w-md divide-y divide-slate-200 rounded-lg border border-slate-300 bg-white">
          {PORTALS.map((p) => (
            <Link key={p.href} href={p.href} className={`${p.theme} block px-5 py-4 hover:bg-slate-50`}>
              <h2 className="text-base font-semibold text-brand-700">{p.title}</h2>
              <p className="mt-0.5 text-sm text-slate-600">{p.text}</p>
            </Link>
          ))}
        </div>
      </main>
      <PhotoCredit className="px-4 pb-3 text-right text-slate-300" />
    </div>
  );
}
