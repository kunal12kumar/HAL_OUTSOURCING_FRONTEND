"use client";

import { useParams } from "next/navigation";
import { VendorsPanel } from "@/cer/features/vendors/VendorsPanel";

export default function VendorsPage() {
  const { id } = useParams();
  return <VendorsPanel evaluationId={id}/>;
}
