"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FileInput } from "@/cer/components/FileInput";
import { fieldClass } from "@/cer/components/ui";
import { api } from "@/cer/services/api";
import { Alert, Button, Card, PageHeader } from "@/components/ui";

const SEQUENCE = [
  ["Requirements", "The local Granite model reads the tender. You check and confirm each certification requirement."],
  ["Vendors", "Add each vendor with its certificates and quotations."],
  ["Screening", "Every vendor is checked against the confirmed requirements. Mandatory gaps stop the vendor."],
  ["Human review", "Anything uncertain is decided by an authorised reviewer, with a recorded reason."],
  ["Evaluation", "Only vendors that pass are compared technically and commercially, then ranked."],
];

export default function NewEvaluation() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [file, setFile] = useState(null);
  const [problem, setProblem] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState();

  async function submit(e) {
    e.preventDefault();
    if (!file) return;
    setBusy(true);
    setError(undefined);
    try {
      const form = new FormData();
      form.append("name", name.trim());
      form.append("tender", file);
      const ev = await api.postForm("/evaluations", form);
      router.push(`/staff/evaluation/certification/${ev.id}/requirements`);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="New evaluation" subtitle="Start with the tender. Vendors are added after its requirements are confirmed." back={{ href: "/staff/evaluation/certification", label: "Certification screening" }} />
      <div className="grid items-start gap-6 lg:grid-cols-5">
        <Card title="Tender details" className="lg:col-span-3" padded={false}>
          <form onSubmit={submit}>
            <div className="space-y-5 p-5">
              <div>
                <label htmlFor="name" className="mb-1 block text-sm font-medium text-slate-700">Evaluation name</label>
                <input id="name" required maxLength={255} value={name} onChange={(e) => setName(e.target.value)} className={`block w-full ${fieldClass}`} placeholder="e.g. Hydraulic pump tender 2026" />
              </div>
              <FileInput label="Tender document (PDF)" allowed={[".pdf"]} onChange={(f, p) => { setFile(f[0] ?? null); setProblem(p); }} />
              <p className="text-xs text-slate-600">Documents stay on this machine. All model processing is local.</p>
              {error && <Alert>{error}</Alert>}
            </div>
            <div className="flex justify-end border-t border-slate-300 bg-slate-50 px-5 py-3">
              <div className="flex gap-2">
                <Button variant="secondary" href="/staff/evaluation/certification">Cancel</Button>
                <Button type="submit" disabled={busy || !file || !!problem || !name.trim()}>{busy ? "Uploading..." : "Create and extract requirements"}</Button>
              </div>
            </div>
          </form>
        </Card>
        <Card title="Sequence of evaluation" className="lg:col-span-2" padded={false}>
          <ol className="divide-y divide-slate-200">
            {SEQUENCE.map(([step, text], i) => (
              <li key={step} className="flex gap-4 px-5 py-3">
                <span className="w-4 shrink-0 text-sm font-semibold tabular-nums text-brand-700">{i + 1}</span>
                <span>
                  <span className="block text-sm font-semibold text-slate-900">{step}</span>
                  <span className="block text-sm text-slate-600">{text}</span>
                </span>
              </li>
            ))}
          </ol>
        </Card>
      </div>
    </>
  );
}
