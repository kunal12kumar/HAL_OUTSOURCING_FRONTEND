"use client";

import Link from "next/link";
import { useState } from "react";
import { Badge, Button, Card, ErrorBox, LinkButton, Notice, PageHeader, Spinner, StatusBadge, Table, Td, formatDate } from "@/cer/components/ui";
import { useApi } from "@/cer/hooks/useApi";
import { api, downloadUrl } from "@/cer/services/api";
import { Button as PortalButton, Modal } from "@/components/ui";

export function ScreeningPanel({ evaluationId }) {
  const ev = useApi(`/evaluations/${evaluationId}`, 4000);
  const vendors = useApi(`/evaluations/${evaluationId}/vendors`, 3000);
  const wf = useApi(`/evaluations/${evaluationId}/workflow`, (d) => (d && d.workflow_status === "RUNNING" ? 1500 : 4000));
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState();
  const criteria = useApi(`/evaluations/${evaluationId}/criteria`, 4000);
  const [warning, setWarning] = useState(false);

  if (wf.error)
    return <ErrorBox error={wf.error}/>;
  if (!wf.data || !vendors.data || !ev.data || (!criteria.data && !criteria.error))
    return <Spinner />;
  const w = wf.data;
  const vs = vendors.data;
  const log = w.node_log;
  const count = (node) => log.filter((e) => e.node === node).length;
  const nVendors = vs.length;
  const running = w.workflow_status === "RUNNING";
  const stage = (done, started) => (done ? "done" : started && running ? "active" : "waiting");
  const screened = Math.max(count("screen_certificates"), vs.filter((v) => v.screening_status === "DONE").length);
  const stages = [
    ["Tender extraction", ev.data.requirements_confirmed_at ? "done" : "waiting", ev.data.requirements_confirmed_at ? "requirements confirmed" : "confirm requirements first"],
    ["Vendor document processing", nVendors > 0 ? "done" : "waiting", `${vs.reduce((a, v) => a + v.documents.length, 0)} documents from ${nVendors} vendors`],
    ["Document classification", nVendors > 0 ? "done" : "waiting", `${vs.reduce((a, v) => a + v.documents.filter((d) => d.document_class !== "UNKNOWN").length, 0)} classified`],
    ["Certificate extraction", stage(nVendors > 0 && screened >= nVendors, w.started), `${screened}/${nVendors} vendors`],
    ["Certificate validation", stage(nVendors > 0 && screened >= nVendors, w.started), "deterministic checks"],
    ["Compliance report generation", stage(w.certification_reports.length > 0, count("merge_screening") > 0), `${w.certification_reports.length} generated`],
    ["Eligibility gate", stage(vs.length > 0 && vs.every((v) => v.eligibility), w.certification_reports.length > 0), "PASS / FAIL / PENDING"],
  ];

  // Without confirmed technical criteria no vendor can be ranked, and a started screening cannot be run again.
  const rankable = criteria.data?.criteria_status === "CONFIRMED" && criteria.data.criteria.some((c) => c.kind === "TECHNICAL" && !c.rejected);
  const criteriaHref = `/staff/evaluation/certification/${evaluationId}/requirements`;
  const start = () => { setWarning(false); act(`/evaluations/${evaluationId}/workflow/start`); };

  async function act(path) {
    setBusy(true);
    setProblem(undefined);
    try {
      await api.post(path);
      await Promise.all([wf.reload(), vendors.reload(), ev.reload()]);
    }
    catch (e) {
      setProblem(e.message);
    }
    finally {
      setBusy(false);
    }
  }

  return (<>
    <PageHeader title="Certification screening" subtitle="The workflow screens every vendor in parallel, builds the compliance report, applies the hard eligibility gate, and only then evaluates PASS vendors." actions={<>
      {!w.started && <Button disabled={busy || nVendors === 0 || !ev.data.requirements_confirmed_at} onClick={() => (rankable ? start() : setWarning(true))}>Start screening workflow</Button>}
      {w.workflow_status === "FAILED" && w.started && !w.awaiting_human_review && w.waiting_for.length > 0 && (<Button disabled={busy} onClick={() => act(`/evaluations/${evaluationId}/workflow/retry`)}>Retry from checkpoint</Button>)}
      {w.awaiting_human_review && <Button disabled={busy} onClick={() => act(`/evaluations/${evaluationId}/workflow/resume`)}>Resume after review</Button>}
    </>}/>
    {warning && (<Modal title="Start without technical criteria?" onClose={() => setWarning(false)}>
      <p className="text-sm text-slate-700">Technical criteria are not confirmed for this evaluation. Vendors will be screened for certification, but <strong>none of them will be ranked</strong>.</p>
      <p className="mt-2 text-sm text-slate-700">Screening cannot be run again for this evaluation once it has started.</p>
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <PortalButton variant="secondary" onClick={start}>Start without ranking</PortalButton>
        <PortalButton href={criteriaHref}>Set up criteria first</PortalButton>
      </div>
    </Modal>)}
    {!w.started && !rankable && (<div className="mb-4"><Notice tone="amber">Technical criteria are not confirmed yet, so vendors cannot be ranked. <Link href={criteriaHref} className="font-medium underline">Set them up on the Requirements step</Link> before starting.</Notice></div>)}
    {problem && <div className="mb-3"><ErrorBox error={problem}/></div>}
    {(ev.data.error || w.errors.length > 0) && <div className="mb-3"><ErrorBox error={[ev.data.error, ...w.errors].filter(Boolean).join(" · ")}/></div>}
    {w.awaiting_human_review && (<div className="mb-4"><Notice tone="amber">The workflow is paused: {w.pending_review.map((p) => p.name).join(", ")} need human review. Record decisions on the Human review tab, then resume. Passing vendors have already moved on.</Notice></div>)}
    <div className="grid items-start gap-6 lg:grid-cols-3">
    <Card title="Progress" className="lg:col-span-1">
      <ol className="divide-y divide-slate-200 border border-slate-300">
      {stages.map(([label, state, note], i) => (<li key={label} className="flex items-start justify-between gap-3 px-3 py-2.5 text-sm">
        <span className="flex gap-3">
          <span className="w-4 shrink-0 tabular-nums text-slate-400">{i + 1}</span>
          <span><span className="block font-medium text-slate-900">{label}</span><span className="block text-xs text-slate-500">{note}</span></span>
        </span>
        <span className={`shrink-0 text-xs font-medium ${state === "done" ? "text-emerald-700" : state === "active" ? "text-blue-700" : "text-slate-400"}`}>{state === "done" ? "Done" : state === "active" ? "In progress" : "Waiting"}</span>
        </li>))}
      </ol>
      {w.certification_reports.length > 0 && <div className="mt-4"><LinkButton download href={downloadUrl(`/evaluations/${evaluationId}/reports/certification`)}>Download certification report (.xlsx)</LinkButton></div>}
    </Card>
    <Card title="Vendors" className="lg:col-span-2">
      <Table head={["Vendor", "Screening", "Eligibility", "Reason", "Downstream"]}>
      {vs.map((v) => {
      const r = w.vendor_results[v.id];
      const entered = r?.technical || r?.commercial;
      return (<tr key={v.id}>
          <Td className="font-medium">{v.name}</Td>
          <Td><StatusBadge status={v.screening_status}/></Td>
          <Td><StatusBadge status={v.eligibility}/></Td>
          <Td className="max-w-sm text-xs text-muted">{v.eligibility_reason ?? v.screening_error ?? "—"}</Td>
          <Td>{v.eligibility === "PASS" ? (entered ? <Badge tone="green">evaluated</Badge> : <Badge>queued</Badge>)
          : v.eligibility ? <Badge tone={v.eligibility === "FAIL" ? "red" : "amber"}>{v.eligibility === "FAIL" ? "stopped" : "waiting"}</Badge> : "—"}</Td>
        </tr>);
    })}
      </Table>
    </Card>
    </div>
    <details className="mt-6">
    <summary className="cursor-pointer text-sm font-medium">Workflow log ({log.length})</summary>
    <div className="mt-2"><Card><Table head={["Time", "Node", "Status", "Detail"]}>
      {log.map((e, i) => (<tr key={i}><Td className="text-muted">{formatDate(e.ts)}</Td><Td className="font-mono text-xs">{e.node}</Td><Td>{e.status}</Td>
        <Td className="text-xs text-muted">{Object.entries(e).filter(([k]) => !["node", "status", "ts"].includes(k)).map(([k, x]) => `${k}=${String(x)}`).join(" ")}</Td></tr>))}
    </Table></Card></div>
    </details>
  </>);
}
