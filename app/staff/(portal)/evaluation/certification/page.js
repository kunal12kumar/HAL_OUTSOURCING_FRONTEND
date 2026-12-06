"use client";

import Link from "next/link";
import { StatusBadge, Table, Td, formatDate } from "@/cer/components/ui";
import { useApi } from "@/cer/hooks/useApi";
import { Alert, Button, Card, PageHeader, Spinner } from "@/components/ui";

export default function Dashboard() {
  const { data, error, loading } = useApi("/evaluations", 10000);
  const sum = (k) => (data ?? []).reduce((a, e) => a + e[k], 0);
  return (
    <>
      <PageHeader
        title="Certification screening"
        subtitle="Vendors must pass certification before technical and commercial evaluation."
        back={{ href: "/staff/evaluation", label: "AI Evaluation" }}
        actions={<Button href="/staff/evaluation/certification/new">New evaluation</Button>}
      />
      {error && <Alert>{error.message}</Alert>}
      {loading && <Spinner />}
      {data && (
        <>
          <dl className="mb-6 grid grid-cols-2 gap-px border border-slate-300 bg-slate-300 md:grid-cols-5">
            {[["Evaluations", data.length], ["Vendors", sum("vendors")], ["Passed certification", sum("pass")], ["Failed certification", sum("fail"), "text-red-700"], ["Awaiting review", sum("pending"), "text-amber-700"]].map(([label, value, color]) => (
              <div key={label} className="bg-white px-4 py-3">
                <dt className="text-xs text-slate-600">{label}</dt>
                <dd className={`mt-1 text-2xl font-semibold tabular-nums ${value && color ? color : "text-slate-900"}`}>{value}</dd>
              </div>
            ))}
          </dl>
          <Card title="Evaluations" padded={false}>
            {data.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-slate-600">No evaluations yet. Choose New evaluation and upload a tender.</p>
            ) : (
              <Table head={["Name", "Status", "Vendors", "Passed", "Failed", "In review", "Created"]}>
                {data.slice(0, 20).map((e) => (
                  <tr key={e.id} className="hover:bg-slate-50">
                    <Td><Link className="font-medium text-brand-700 hover:underline" href={`/staff/evaluation/certification/${e.id}/${["CREATED", "EXTRACTING_REQUIREMENTS", "REQUIREMENTS_PENDING_CONFIRMATION"].includes(e.workflow_status) ? "requirements" : "screening"}`}>{e.name}</Link></Td>
                    <Td><StatusBadge status={e.workflow_status} /></Td>
                    <Td className="tabular-nums">{e.vendors}</Td>
                    <Td className="tabular-nums">{e.pass}</Td>
                    <Td className="tabular-nums">{e.fail}</Td>
                    <Td className="tabular-nums">{e.pending}</Td>
                    <Td className="whitespace-nowrap text-slate-600">{formatDate(e.created_at)}</Td>
                  </tr>
                ))}
              </Table>
            )}
          </Card>
        </>
      )}
    </>
  );
}
