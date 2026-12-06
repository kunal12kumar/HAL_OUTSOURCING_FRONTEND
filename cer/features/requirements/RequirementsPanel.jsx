"use client";

import { useState } from "react";
import { Badge, Button, Card, Empty, ErrorBox, Notice, Spinner, StatusBadge, formatDate } from "@/cer/components/ui";
import { useApi } from "@/cer/hooks/useApi";
import { api } from "@/cer/services/api";
import { MONTHS_CONDITION, ONLY_MONTHS, monthsIn, monthsText, validMonths } from "./validity";

const INPUT = "rounded-md border border-slate-300 bg-white px-2 py-1";
const RULE = "VALIDITY_RULE";
const CAT_LABEL = { X: "Category X", Y: "Category Y", Z: "Category Z", OTHER_CERTIFICATION: "Other certifications", ELIGIBILITY_CONDITION: "Eligibility conditions" };

export function RequirementsPanel({ evaluationId }) {
  const { data: ev, error, reload } = useApi(`/evaluations/${evaluationId}`, (d) => (d && ["EXTRACTING_REQUIREMENTS", "CREATED"].includes(d.workflow_status) ? 2000 : false));
  const [decisions, setDecisions] = useState({});
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState();
  const [extra, setExtra] = useState({ category: "OTHER_CERTIFICATION", description: "", standard: "", version: "", supporting_text: "", months: "" });
  const [additions, setAdditions] = useState([]);

  if (error)
    return <ErrorBox error={error}/>;
  if (!ev)
    return <Spinner />;
  const confirmed = ev.requirements_confirmed_at !== null;
  const extracting = ev.workflow_status === "EXTRACTING_REQUIREMENTS" || ev.workflow_status === "CREATED";
  const reqs = ev.requirements;
  const unresolved = reqs.filter((r) => r.needs_human_review && !decisions[r.requirement_code]);
  const badMonths = Object.entries(decisions).filter(([, d]) => d.months !== undefined && !(validMonths(d.months) || (!d.rule && d.months === ""))).map(([code]) => code);
  const addingRule = extra.category === RULE;
  const groups = Object.keys(CAT_LABEL).map((c) => [c, reqs.filter((r) => r.category === c)]).filter(([, l]) => l.length);

  const setD = (code, d) => setDecisions((s) => { const n = { ...s }; if (d)
    n[code] = d;
  else
    delete n[code]; return n; });

  async function confirm() {
    setBusy(true);
    setProblem(undefined);
    try {
      const body = {
        decisions: Object.entries(decisions).map(([requirement_id, d]) => ({ requirement_id, action: d.action, reason: d.reason, edits: d.edits })),
        additions: additions.map((a) => a.category === RULE
          ? { category: "ELIGIBILITY_CONDITION", description: monthsText(a.months), mandatory: true, supporting_text: a.supporting_text }
          : { category: a.category, description: a.description, mandatory: true, standard: a.standard || null, version: a.version || null, supporting_text: a.supporting_text }),
      };
      await api.post(`/evaluations/${evaluationId}/requirements/confirm`, body);
      await reload();
    }
    catch (e) {
      setProblem(e.message);
    }
    finally {
      setBusy(false);
    }
  }

  return (<Card title="Certification requirements" actions={confirmed
      ? <Badge tone="green">Confirmed by {ev.requirements_confirmed_by} · {formatDate(ev.requirements_confirmed_at)}</Badge>
      : <StatusBadge status={ev.workflow_status}/>}>
    {extracting && <Spinner label="Granite is extracting requirements from the tender (local inference, can take a minute)…"/>}
    {ev.workflow_status === "FAILED" && <ErrorBox error={ev.error ?? "Extraction failed"}/>}
    {!extracting && reqs.length === 0 && ev.workflow_status !== "FAILED" && <Empty>No requirements were extracted. Add them manually below (each must quote the tender).</Empty>}
    {!confirmed && reqs.length > 0 && (<Notice tone="amber">Nothing is confirmed automatically. Review every requirement against the quoted tender text. Items flagged for review need an explicit decision.</Notice>)}
    <div className="mt-4 space-y-6">
    {groups.map(([cat, list]) => (<div key={cat}>
      <h3 className="mb-2 text-sm font-semibold text-slate-900">{CAT_LABEL[cat]}</h3>
      <ul className="divide-y divide-slate-300 border border-slate-300">
        {list.map((r) => (<RequirementRow key={r.requirement_code} r={r} locked={confirmed} decision={decisions[r.requirement_code]} onChange={(d) => setD(r.requirement_code, d)}/>))}
      </ul>
      </div>))}
    </div>

    {!confirmed && !extracting && (<div className="mt-6 space-y-4 border-t border-line pt-4">
      <details>
      <summary className="cursor-pointer text-sm font-medium">Add a requirement the extractor missed</summary>
      <div className="mt-3 grid gap-2 md:grid-cols-2">
        <select aria-label="Type of requirement" value={extra.category} onChange={(e) => setExtra({ ...extra, category: e.target.value })} className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm">
        {["X", "Y", "Z", "OTHER_CERTIFICATION"].map((c) => <option key={c} value={c}>{CAT_LABEL[c]}</option>)}
        <option value={RULE}>Validity rule for all certificates</option>
        </select>
        {addingRule
          ? <input aria-label="Months of validity required" inputMode="numeric" placeholder="Months of validity required (e.g. 6)" value={extra.months} onChange={(e) => setExtra({ ...extra, months: e.target.value.trim() })} className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm"/>
          : <>
            <input placeholder="Description" value={extra.description} onChange={(e) => setExtra({ ...extra, description: e.target.value })} className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm"/>
            <input placeholder="Standard (e.g. ISO 9001)" value={extra.standard} onChange={(e) => setExtra({ ...extra, standard: e.target.value })} className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm"/>
            <input placeholder="Version / year" value={extra.version} onChange={(e) => setExtra({ ...extra, version: e.target.value })} className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm"/>
          </>}
        <textarea placeholder="Exact tender text that states it (must exist in the tender)" value={extra.supporting_text} onChange={(e) => setExtra({ ...extra, supporting_text: e.target.value })} className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm md:col-span-2" rows={2}/>
        <Button variant="secondary" disabled={!(addingRule ? validMonths(extra.months) : extra.description) || extra.supporting_text.length < 10} onClick={() => { setAdditions([...additions, extra]); setExtra({ ...extra, description: "", standard: "", version: "", supporting_text: "", months: "" }); }}>Queue addition</Button>
      </div>
      {additions.length > 0 && <p className="mt-2 text-xs text-muted">{additions.length} addition(s) queued, sent on confirm.</p>}
      </details>
      {problem && <ErrorBox error={problem}/>}
      {badMonths.length > 0 && <p className="text-sm text-amber-800">Enter the months of validity as a whole number from 1 to 120: {badMonths.join(", ")}</p>}
      {unresolved.length > 0 && <p className="text-sm text-amber-800">{unresolved.length} flagged requirement(s) still need a decision: {unresolved.map((u) => u.requirement_code).join(", ")}</p>}
      <Button onClick={confirm} disabled={busy || extracting || unresolved.length > 0 || badMonths.length > 0 || (reqs.length === 0 && additions.length === 0)}>
      {busy ? "Confirming…" : "Confirm requirements"}
      </Button>
    </div>)}
  </Card>);
}

function RequirementRow({ r, locked, decision, onChange }) {
  const conds = r.validation_conditions?.conditions ?? [];
  const isCert = Boolean(r.standard || r.certificate_name);
  const text = `${r.description} ${r.supporting_text}`;
  const months = monthsIn(text);
  const ownRule = conds.find((c) => MONTHS_CONDITION.test(c));
  // A months rule the screening service will not calculate unless the reviewer sets it up here.
  const missed = months && !r.rejected && !ownRule && !(r.category === "ELIGIBILITY_CONDITION" && MONTHS_CONDITION.test(r.description));

  function choose(value) {
    if (!value) return onChange(undefined);
    if (value === "rule") return onChange(ruleDecision(months ?? ""));
    onChange({ action: value, edits: value === "edit" ? {} : undefined });
  }
  function ruleDecision(value) {
    return { action: "edit", rule: true, months: value, edits: { category: "ELIGIBILITY_CONDITION", description: monthsText(value || 0), validation_conditions: [] } };
  }
  function setOwnMonths(value) {
    const edits = { ...decision.edits };
    if (value === "") delete edits.validation_conditions;
    else edits.validation_conditions = [...conds.filter((c) => !ONLY_MONTHS.test(c)), monthsText(value)];
    onChange({ ...decision, months: value, edits });
  }
  return (<li className={`grid gap-4 p-4 md:grid-cols-[1fr_16rem] ${r.rejected ? "opacity-60" : ""} ${r.needs_human_review && !locked ? "bg-amber-50" : "bg-white"}`}>
    <div>
    <div className="flex flex-wrap items-center gap-2">
    <span className="font-mono text-xs text-muted">{r.requirement_code}</span>
    <Badge tone={r.mandatory ? "blue" : "gray"}>{r.mandatory ? "Mandatory" : "Optional"}</Badge>
    {r.standard && <Badge>{r.standard}{r.version ? ` · ${r.version}` : ""}</Badge>}
    <Badge>{r.source_page ? `Tender page ${r.source_page}` : "page not located"}</Badge>
    {r.rejected && <Badge tone="red">Rejected</Badge>}
    {r.confirmed && <Badge tone="green">Confirmed</Badge>}
    {r.needs_human_review && !locked && <Badge tone="amber">Needs your decision</Badge>}
    </div>
    <p className="mt-2 text-sm font-medium">{r.description}</p>
    <blockquote className="mt-1 border-l-2 border-line pl-3 text-sm italic text-muted">“{r.supporting_text}”</blockquote>
    {conds.length > 0 && <p className="mt-1 text-xs text-muted">Conditions: {conds.join("; ")}</p>}
    {r.review_reasons && r.review_reasons.length > 0 && (<ul className="mt-2 list-inside list-disc text-xs text-amber-800">{r.review_reasons.map((x) => <li key={x}>{x}</li>)}</ul>)}
    {missed && !locked && !decision?.rule && !decision?.months && (<p className="mt-2 border-l-2 border-amber-500 pl-3 text-sm text-amber-900">
      This mentions {months} months of validity, which will not be calculated as it stands. {isCert ? "Choose Edit then accept and enter the months." : "Choose Apply as validity rule."}
    </p>)}
    </div>
    {!locked && (<div className="flex flex-col gap-2 text-sm">
      <span className="text-xs font-medium text-slate-600">Your decision</span>
      <select aria-label={`Decision for ${r.requirement_code}`} value={decision?.rule ? "rule" : decision?.action ?? ""} className={INPUT} onChange={(e) => choose(e.target.value)}>
      <option value="">{r.needs_human_review ? "Choose…" : "Accept (default)"}</option>
      <option value="accept">Accept as extracted</option>
      <option value="edit">Edit then accept</option>
      {!isCert && <option value="rule">Apply as validity rule</option>}
      <option value="reject">Reject</option>
      </select>
      {decision?.action === "reject" && (<input aria-label="Reason" placeholder="Reason (required)" value={decision.reason ?? ""} onChange={(e) => onChange({ ...decision, reason: e.target.value })} className="rounded-md border border-slate-300 bg-white px-2 py-1"/>)}
      {decision?.rule && (<>
        <label className="flex flex-col gap-1">Months of validity required
          <input inputMode="numeric" value={decision.months} onChange={(e) => onChange(ruleDecision(e.target.value.trim()))} className={INPUT}/>
        </label>
        <p className="text-xs text-slate-600">Any certificate expiring sooner than this will fail, for every vendor. Only the months are applied: if the sentence also asks for something else, add that as a separate requirement.</p>
      </>)}
      {decision?.action === "reject" && months && (<p className="text-xs text-amber-900">If you reject this, remaining validity will not be checked. Certificates close to expiry will pass.</p>)}
      {decision?.action === "edit" && !decision.rule && (<>
        <input aria-label="Certificate name" placeholder="Certificate name" defaultValue={r.certificate_name ?? ""} onChange={(e) => onChange({ ...decision, edits: { ...decision.edits, certificate_name: e.target.value || null } })} className="rounded-md border border-slate-300 bg-white px-2 py-1"/>
        <input aria-label="Standard" placeholder="Standard" defaultValue={r.standard ?? ""} onChange={(e) => onChange({ ...decision, edits: { ...decision.edits, standard: e.target.value || null } })} className="rounded-md border border-slate-300 bg-white px-2 py-1"/>
        <input aria-label="Version" placeholder="Version" defaultValue={r.version ?? ""} onChange={(e) => onChange({ ...decision, edits: { ...decision.edits, version: e.target.value || null } })} className="rounded-md border border-slate-300 bg-white px-2 py-1"/>
        <label className="flex items-center gap-1"><input type="checkbox" defaultChecked={r.mandatory} onChange={(e) => onChange({ ...decision, edits: { ...decision.edits, mandatory: e.target.checked } })}/> mandatory</label>
        {isCert && (<label className="flex flex-col gap-1">Months of validity required (optional)
          <input inputMode="numeric" value={decision.months ?? ""} placeholder={months ? String(months) : ""} onChange={(e) => setOwnMonths(e.target.value.trim())} className={INPUT}/>
        </label>)}
      </>)}
    </div>)}
  </li>);
}
