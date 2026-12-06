"use client";

import { useParams } from "next/navigation";
import { ReviewPanel } from "@/cer/features/review/ReviewPanel";

export default function ReviewPage() {
  const { id } = useParams();
  return <ReviewPanel evaluationId={id}/>;
}
