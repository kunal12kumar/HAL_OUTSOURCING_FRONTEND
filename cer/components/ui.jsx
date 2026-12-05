"use client";

// The screening screens use the portal's own components, so both look the same.
import Link from "next/link";
import { Alert, Badge as PortalBadge, Button as PortalButton, Card as PortalCard, Empty, Spinner, Stat as PortalStat } from "@/components/ui";

export { Empty, Spinner };

export const fieldClass = "rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400";

// Heading of one step inside an evaluation. The evaluation's own title sits above it.
export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="text-base font-semibold text-slate-900">{title}</h2>
        {subtitle && <p className="mt-0.5 max-w-3xl text-sm text-slate-600">{subtitle}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-2">{actions}</div>
    </div>
  );
}

export function Card({ title, actions, children, className }) {
  return <PortalCard title={title} actions={actions} className={className}>{children}</PortalCard>;
}

export function Button({ type = "submit", ...props }) {
  return <PortalButton type={type} {...props} />;
}

export function LinkButton({ href, children, variant = "secondary", download }) {
  if (!download) return <PortalButton href={href} variant={variant}>{children}</PortalButton>;
  return <a href={href} className="inline-flex items-center rounded-md bg-white px-3.5 py-2 text-sm font-medium text-slate-700 ring-1 ring-inset ring-slate-300 hover:bg-slate-50">{children}</a>;
}

const STATUS_TONE = {
  PASS: "green", COMPLIANT: "green", MEETS: "green", QUALIFIED: "green", VALID: "green", COMPLETED: "green", DONE: "green", CONFIRMED: "green",
  FAIL: "red", MISSING: "red", EXPIRED: "red", MISMATCH: "red", DEVIATES: "red", NOT_QUALIFIED: "red", FAILED: "red",
  PENDING_HUMAN_REVIEW: "amber", NEEDS_HUMAN_REVIEW: "amber", NEEDS_REVIEW: "amber", MISSING_DETAIL: "amber",
  AWAITING_HUMAN_REVIEW: "amber", REQUIREMENTS_PENDING_CONFIRMATION: "amber", PENDING_CONFIRMATION: "amber",
  RUNNING: "blue", SCREENING: "blue", EXTRACTING: "blue", EXTRACTING_REQUIREMENTS: "blue",
};

export function Badge({ tone = "gray", children }) {
  return <PortalBadge tone={tone === "gray" ? "slate" : tone}>{children}</PortalBadge>;
}

export function StatusBadge({ status }) {
  const s = status ?? "NOT_SCREENED";
  const words = s.replaceAll("_", " ").toLowerCase();
  return <Badge tone={STATUS_TONE[s] ?? "gray"}>{words.charAt(0).toUpperCase() + words.slice(1)}</Badge>;
}

export function Stat({ label, value, tone }) {
  const color = tone?.includes("red") ? "red" : tone?.includes("amber") ? "amber" : undefined;
  return <PortalStat label={label} value={value} tone={color} />;
}

export function ErrorBox({ error }) {
  return <Alert>{typeof error === "string" ? error : error.message}</Alert>;
}

export function Notice({ tone = "blue", children }) {
  return <Alert tone={tone}>{children}</Alert>;
}

export function Table({ head, children }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-50">
          <tr className="border-b border-slate-300 text-xs text-slate-600">
            {head.map((h, i) => <th key={i} className="whitespace-nowrap px-3 py-2 font-semibold">{h}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200">{children}</tbody>
      </table>
    </div>
  );
}

export const Td = ({ children, className = "" }) => <td className={`px-3 py-2 align-top ${className}`}>{children}</td>;

export function formatDate(iso) {
  if (!iso) return "—";
  // The service stores UTC but some responses omit the zone marker.
  const utc = /(Z|[+-]\d\d:?\d\d)$/.test(iso) ? iso : `${iso}Z`;
  return new Date(utc).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}
