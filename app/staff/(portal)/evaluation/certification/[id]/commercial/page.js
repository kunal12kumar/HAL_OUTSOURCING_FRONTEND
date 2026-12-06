"use client";

import { useParams } from "next/navigation";
import { CommercialPanel } from "@/cer/features/reports/CommercialPanel";

export default function CommercialPage() {
  const { id } = useParams();
  return <CommercialPanel evaluationId={id}/>;
}
