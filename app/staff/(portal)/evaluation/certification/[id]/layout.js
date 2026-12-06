"use client";

import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { ServiceStatus } from "@/cer/components/ServiceStatus";
import { StatusBadge, formatDate } from "@/cer/components/ui";
import { useApi } from "@/cer/hooks/useApi";

const BASE = "/staff/evaluation/certification";
const GROUPS = [
  ["Certification", [["requirements", "Requirements"], ["vendors", "Vendors"], ["screening", "Screening"], ["certification", "Compliance report"], ["review", "Human review"]]],
  ["Evaluation of passed vendors", [["technical", "Technical"], ["commercial", "Commercial"], ["results", "Final results"]]],
];
const STEPS = GROUPS.flatMap(([, steps]) => steps);

export default function EvaluationLayout({ children }) {
  const { id } = useParams();
  const path = usePathname();
  const { data } = useApi(`/evaluations/${id}`, 5000);
  const current = STEPS.findIndex(([slug]) => path === `${BASE}/${id}/${slug}`);
  const previous = STEPS[current - 1];
  const next = current >= 0 ? STEPS[current + 1] : undefined;

  return (
    <>
      <Link href={BASE} className="text-xs font-medium text-brand-700 hover:underline">&larr; All evaluations</Link>
      <div className="mt-2 border border-slate-300 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-xl font-semibold text-slate-900">{data?.name ?? "Evaluation"}</h1>
              {data && <StatusBadge status={data.workflow_status} />}
            </div>
            {data && <p className="mt-0.5 text-xs text-slate-500">Created {formatDate(data.created_at)}</p>}
          </div>
          <ServiceStatus />
        </div>
        <nav aria-label="Evaluation steps" className="flex overflow-x-auto border-t border-slate-300 bg-slate-50">
          {GROUPS.map(([group, steps], g) => (
            <div key={group} className={`shrink-0 grow ${g ? "border-l-2 border-slate-400" : ""}`}>
              <p className="border-b border-slate-200 px-3 py-1 text-xs text-slate-500">{group}</p>
              <ol className="flex">
                {steps.map(([slug, label]) => {
                  const n = STEPS.findIndex(([s]) => s === slug) + 1;
                  const active = current === n - 1;
                  return (
                    <li key={slug} className="grow border-r border-slate-200 last:border-r-0">
                      <Link href={`${BASE}/${id}/${slug}`} aria-current={active ? "page" : undefined}
                        className={`flex h-full items-center gap-2 whitespace-nowrap px-3 py-2.5 text-sm ${active ? "bg-brand font-medium text-white" : "text-slate-700 hover:bg-white"}`}>
                        <span className={`tabular-nums ${active ? "text-white/70" : "text-slate-400"}`}>{n}</span>
                        {label}
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </div>
          ))}
        </nav>
      </div>
      <div className="mt-6">{children}</div>
      {current >= 0 && (
        <div className="mt-8 flex justify-between gap-3 border-t border-slate-300 pt-3 text-sm font-medium">
          {previous ? <Link href={`${BASE}/${id}/${previous[0]}`} className="text-brand-700 hover:underline">&larr; {previous[1]}</Link> : <span />}
          {next && <Link href={`${BASE}/${id}/${next[0]}`} className="text-brand-700 hover:underline">{next[1]} &rarr;</Link>}
        </div>
      )}
    </>
  );
}
