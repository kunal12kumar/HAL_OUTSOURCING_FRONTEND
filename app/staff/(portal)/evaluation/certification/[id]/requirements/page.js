"use client";

import { useParams } from "next/navigation";
import { CriteriaPanel } from "@/cer/features/criteria/CriteriaPanel";
import { RequirementsPanel } from "@/cer/features/requirements/RequirementsPanel";

export default function RequirementsPage() {
  const { id } = useParams();
  return (<div className="space-y-8">
    <RequirementsPanel evaluationId={id}/>
    <CriteriaPanel evaluationId={id}/>
  </div>);
}
