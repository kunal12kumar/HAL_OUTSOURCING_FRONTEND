"use client";

import { useRef, useState } from "react";

const ALLOWED = [".pdf", ".png", ".jpg", ".jpeg", ".zip"];
const MAX_MB = 50;

/** Client-side pre-check only; the backend re-validates extension, magic bytes, size and ZIP contents. */
export function validateFiles(files, allowed = ALLOWED) {
  for (const f of files) {
    const ext = f.name.toLowerCase().slice(f.name.lastIndexOf("."));
    if (!allowed.includes(ext)) return `${f.name}: unsupported type (allowed: ${allowed.join(", ")})`;
    if (f.size > MAX_MB * 1024 * 1024) return `${f.name}: larger than ${MAX_MB} MB`;
    if (f.size === 0) return `${f.name}: empty file`;
  }
  return null;
}

const size = (bytes) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

export function FileInput({ label, multiple, allowed = ALLOWED, onChange }) {
  const ref = useRef(null);
  const [files, setFiles] = useState([]);
  const [problem, setProblem] = useState(null);
  const [over, setOver] = useState(false);

  function choose(list) {
    const next = multiple ? list : list.slice(0, 1);
    const p = validateFiles(next, allowed);
    setFiles(next);
    setProblem(p);
    onChange(next, p);
    if (ref.current) ref.current.value = "";
  }

  return (
    <div>
      <p className="mb-1 text-sm font-medium text-slate-700">{label}</p>
      <div
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); choose(Array.from(e.dataTransfer.files)); }}
        className={`border border-dashed px-4 py-5 text-center ${over ? "border-brand bg-brand-50" : "border-slate-400 bg-slate-50"}`}
      >
        <p className="text-sm text-slate-700">
          Drag {multiple ? "files" : "the file"} here or{" "}
          <button type="button" onClick={() => ref.current?.click()} className="font-medium text-brand-700 underline underline-offset-2">browse</button>
        </p>
        <p className="mt-1 text-xs text-slate-500">{allowed.join(", ")} &middot; up to {MAX_MB} MB each</p>
        <input ref={ref} type="file" multiple={multiple} accept={allowed.join(",")} aria-label={label} className="sr-only" tabIndex={-1} onChange={(e) => choose(Array.from(e.target.files ?? []))} />
      </div>
      {files.length > 0 && (
        <ul className="divide-y divide-slate-200 border border-t-0 border-slate-300 bg-white">
          {files.map((f, i) => (
            <li key={`${f.name}-${i}`} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
              <span className="min-w-0 truncate text-slate-800">{f.name}</span>
              <span className="flex shrink-0 items-center gap-3 text-xs text-slate-500">
                {size(f.size)}
                <button type="button" onClick={() => choose(files.filter((_, n) => n !== i))} className="font-medium text-red-700 hover:underline">Remove</button>
              </span>
            </li>
          ))}
        </ul>
      )}
      {problem && <p role="alert" className="mt-1 text-xs text-red-700">{problem}</p>}
    </div>
  );
}
