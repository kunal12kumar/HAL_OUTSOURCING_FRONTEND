"use client";

import { fieldClass } from "@/cer/components/ui";
import { useApi } from "@/cer/hooks/useApi";
import { useReviewerToken } from "@/cer/hooks/useReviewerToken";

// Approvals in the screening service need a reviewer token. It stays in this browser tab only.
export function ReviewerToken() {
  const [token, setToken] = useReviewerToken();
  const health = useApi("/health", 30000);
  return (
    <div className="text-right">
      <label className="flex items-center gap-2 text-sm text-slate-700">
        Reviewer token
        <input type="password" autoComplete="off" value={token} onChange={(e) => setToken(e.target.value)} placeholder="For approvals" className={`w-48 ${fieldClass}`} />
      </label>
      {health.error && <p role="alert" className="mt-1 text-xs text-red-700">The screening service is not reachable.</p>}
    </div>
  );
}
