"use client";

import { useParams } from "next/navigation";
import { TechnicalPanel } from "@/cer/features/reports/TechnicalPanel";

export default function TechnicalPage() {
  const { id } = useParams();
  return <TechnicalPanel evaluationId={id}/>;
}
