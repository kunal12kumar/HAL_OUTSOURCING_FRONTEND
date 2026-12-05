"use client";

import { useParams } from "next/navigation";
import { CertificationMatrix } from "@/cer/features/reports/CertificationMatrix";

export default function CertificationPage() {
  const { id } = useParams();
  return <CertificationMatrix evaluationId={id}/>;
}
