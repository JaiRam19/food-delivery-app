"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "motion/react";
import { FileText, Trash2, UploadCloud } from "lucide-react";
import { useRef, useState } from "react";
import { ModeBadge } from "@/components/ai/chat-view";
import { RequireAuth } from "@/components/require-auth";
import { EmptyState, ErrorState, PageHeader, StatusBadge } from "@/components/ui";
import { toast } from "@/components/ui/toast";
import { aiApi } from "@/lib/ai/client";
import { cn, dateTime } from "@/lib/format";

const STATUS_MAP = { UPLOADED: "PENDING", PROCESSING: "ON_THE_WAY", INDEXED: "DELIVERED", FAILED: "CANCELLED" } as const;

function Knowledge() {
  const qc = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  const [collection, setCollection] = useState("policies");
  const mode = useQuery({ queryKey: ["ai-mode"], queryFn: aiApi.mode });
  const docs = useQuery({
    queryKey: ["ai-docs"],
    queryFn: aiApi.documents,
    refetchInterval: (q) => (q.state.data?.some((d) => d.status === "UPLOADED" || d.status === "PROCESSING") ? 1500 : false),
  });
  const upload = useMutation({
    mutationFn: (files: File[]) => Promise.all(files.map((f) => aiApi.uploadDocument(f, collection))),
    onSuccess: (r) => {
      toast.success(`${r.length} file(s) uploaded for ingestion`);
      qc.invalidateQueries({ queryKey: ["ai-docs"] });
    },
    onError: (e) => toast.error(String(e)),
  });
  const del = useMutation({
    mutationFn: aiApi.deleteDocument,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["ai-docs"] }),
  });

  return (
    <div className="container-page max-w-5xl py-10">
      <PageHeader title="Knowledge base" subtitle="Upload documents for RAG: chunked, embedded and stored in a vector DB by ai-service" action={<ModeBadge mode={mode.data} />} />

      <div className="mb-4 flex items-end gap-3">
        <label className="w-56">
          <span className="label">Collection</span>
          <input className="input" value={collection} onChange={(e) => setCollection(e.target.value)} placeholder="policies" />
        </label>
        <p className="pb-3 text-xs text-slate-400">Agents search the collections listed in their config (Admin → Agents).</p>
      </div>

      <motion.div
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          upload.mutate(Array.from(e.dataTransfer.files));
        }}
        onClick={() => input.current?.click()}
        animate={{ scale: drag ? 1.02 : 1 }}
        className={cn("card flex cursor-pointer flex-col items-center gap-2 border-2 border-dashed p-12 text-center transition", drag ? "border-royal-400 bg-royal-50" : "border-royal-200 hover:border-royal-300")}
      >
        <motion.div animate={{ y: upload.isPending ? [0, -10, 0] : 0 }} transition={{ duration: 0.8, repeat: upload.isPending ? Infinity : 0 }}>
          <UploadCloud className="h-12 w-12 text-royal-400" />
        </motion.div>
        <p className="font-bold text-royal-900">{upload.isPending ? "Uploading…" : "Drop files here or click to browse"}</p>
        <p className="text-xs text-slate-400">PDF, TXT, MD, DOCX, CSV, JSON, HTML</p>
        <input ref={input} type="file" multiple hidden onChange={(e) => e.target.files && upload.mutate(Array.from(e.target.files))} />
      </motion.div>

      <div className="mt-8">
        {docs.isLoading ? (
          <div className="skeleton h-32" />
        ) : docs.isError ? (
          <ErrorState error={docs.error} onRetry={() => docs.refetch()} />
        ) : docs.data?.length === 0 ? (
          <EmptyState emoji="📚" title="No documents yet" text="Upload menus, refund policies or nutrition guides; the Support Agent and Nutrition Coach will cite them." />
        ) : (
          <div className="card divide-y divide-royal-50">
            <AnimatePresence initial={false}>
              {docs.data?.map((d) => (
                <motion.div key={d.id} layout initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, height: 0 }} className="flex items-center gap-4 p-4">
                  <FileText className="h-8 w-8 shrink-0 text-royal-400" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-royal-900">{d.name}</p>
                    <p className="text-xs text-slate-400">
                      {d.collection} · {(d.size / 1024).toFixed(1)} KB · {dateTime(d.createdAt)}
                      {d.status === "INDEXED" && ` · ${d.chunks} chunks`}
                      {d.error && <span className="text-red-500"> · {d.error}</span>}
                    </p>
                    {(d.status === "UPLOADED" || d.status === "PROCESSING") && (
                      <div className="mt-2 h-1 w-48 overflow-hidden rounded-full bg-royal-50">
                        <motion.div className="h-full w-1/3 rounded-full bg-royal-400" animate={{ x: ["-100%", "300%"] }} transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut" }} />
                      </div>
                    )}
                  </div>
                  <StatusBadge status={STATUS_MAP[d.status]} label={d.status} />
                  <button className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-500" onClick={() => del.mutate(d.id)}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}

export default function KnowledgePage() {
  return (
    <RequireAuth>
      <Knowledge />
    </RequireAuth>
  );
}
