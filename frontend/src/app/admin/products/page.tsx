"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Percent, Plus, Tag, Trash2, Upload } from "lucide-react";
import { useState } from "react";
import { ErrorState, Field, Modal, PageHeader, ServiceTag, Spinner } from "@/components/ui";
import { toast } from "@/components/ui/toast";
import { friendlyError } from "@/lib/api";
import { CATEGORIES, categoryMeta } from "@/lib/categories";
import { money } from "@/lib/format";
import { productApi } from "@/lib/services";
import type { ProductDto } from "@/lib/types";

const EMPTY: ProductDto = { productName: "", productCategory: "Snacks", stock: 100, price: 0, manufactureDate: "", expirationDate: "" };

function ProductForm({ initial, onDone }: { initial?: ProductDto; onDone: () => void }) {
  const qc = useQueryClient();
  const [p, setP] = useState<ProductDto>(initial ?? EMPTY);
  const save = useMutation({
    mutationFn: () => (initial?.productId ? productApi.update(initial.productId, p) : productApi.add(p)),
    onSuccess: () => {
      toast.success("Product saved");
      qc.invalidateQueries({ queryKey: ["admin-products"] });
      qc.invalidateQueries({ queryKey: ["products"] });
      onDone();
    },
    onError: (e) => toast.error(friendlyError(e)),
  });
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
      <Field label="Name"><input required className="input" value={p.productName} onChange={(e) => setP({ ...p, productName: e.target.value })} /></Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Category" hint="New categories need a DATA_ROLE in Keycloak">
          <input list="cats" required className="input" value={p.productCategory} onChange={(e) => setP({ ...p, productCategory: e.target.value })} />
          <datalist id="cats">{CATEGORIES.map((c) => <option key={c.name} value={c.name} />)}</datalist>
        </Field>
        <Field label="Price (₹)"><input type="number" step="0.01" min="0" required className="input" value={p.price} onChange={(e) => setP({ ...p, price: Number(e.target.value) })} /></Field>
        <Field label="Stock"><input type="number" min="0" required className="input" value={p.stock} onChange={(e) => setP({ ...p, stock: Number(e.target.value) })} /></Field>
        <Field label="Manufactured"><input type="date" className="input" value={p.manufactureDate ?? ""} onChange={(e) => setP({ ...p, manufactureDate: e.target.value })} /></Field>
        <Field label="Expires"><input type="date" className="input" value={p.expirationDate ?? ""} onChange={(e) => setP({ ...p, expirationDate: e.target.value })} /></Field>
      </div>
      <div className="flex justify-end">
        <button className="btn-primary" disabled={save.isPending}>{save.isPending && <Spinner className="h-4 w-4 text-white" />} Save</button>
      </div>
    </form>
  );
}

function BulkForm({ onDone }: { onDone: () => void }) {
  const qc = useQueryClient();
  const [text, setText] = useState(JSON.stringify([{ ...EMPTY, productName: "Masala Chips", price: 40 }], null, 2));
  const save = useMutation({
    mutationFn: () => productApi.addAll(JSON.parse(text)),
    onSuccess: (r) => {
      toast.success(`${r.length} products added`);
      qc.invalidateQueries({ queryKey: ["admin-products"] });
      onDone();
    },
    onError: (e) => toast.error(friendlyError(e)),
  });
  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-500">POST /api/products/add-all with a JSON array of ProductDto.</p>
      <textarea rows={12} className="input font-mono text-xs" value={text} onChange={(e) => setText(e.target.value)} />
      <div className="flex justify-end"><button className="btn-primary" onClick={() => save.mutate()} disabled={save.isPending}>Add all</button></div>
    </div>
  );
}

function PricingForm({ kind, onDone }: { kind: "discount" | "flat"; onDone: () => void }) {
  const qc = useQueryClient();
  const [cat, setCat] = useState("Snacks");
  const [a, setA] = useState(10);
  const [b, setB] = useState(1);
  const run = useMutation({
    mutationFn: () => (kind === "discount" ? productApi.applyDiscount(a, cat, b) : productApi.applyFlatPrice(a, cat)),
    onSuccess: (r) => {
      toast.success(`Updated ${r.length} products in ${cat}`);
      qc.invalidateQueries({ queryKey: ["admin-products"] });
      qc.invalidateQueries({ queryKey: ["products"] });
      onDone();
    },
    onError: (e) => toast.error(friendlyError(e)),
  });
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); run.mutate(); }}>
      <Field label="Category">
        <select className="input" value={cat} onChange={(e) => setCat(e.target.value)}>{CATEGORIES.map((c) => <option key={c.name}>{c.name}</option>)}</select>
      </Field>
      {kind === "discount" ? (
        <div className="grid grid-cols-2 gap-4">
          <Field label="Discount %"><input type="number" min="1" max="90" className="input" value={a} onChange={(e) => setA(Number(e.target.value))} /></Field>
          <Field label="Eligible qty (stock ≥)"><input type="number" min="0" className="input" value={b} onChange={(e) => setB(Number(e.target.value))} /></Field>
        </div>
      ) : (
        <Field label="Flat price (₹)"><input type="number" min="0" step="0.01" className="input" value={a} onChange={(e) => setA(Number(e.target.value))} /></Field>
      )}
      <div className="flex items-center justify-between">
        <ServiceTag name={kind === "discount" ? "PUT /apply-discount" : "PUT /apply-flatPrice"} />
        <button className="btn-accent" disabled={run.isPending}>Apply</button>
      </div>
    </form>
  );
}

export default function AdminProducts() {
  const qc = useQueryClient();
  const [modal, setModal] = useState<null | "add" | "bulk" | "discount" | "flat" | ProductDto>(null);
  const [filter, setFilter] = useState("");
  const products = useQuery({ queryKey: ["admin-products"], queryFn: productApi.all });
  const del = useMutation({
    mutationFn: (id: number) => productApi.remove(id),
    onSuccess: () => {
      toast.success("Product deleted");
      qc.invalidateQueries({ queryKey: ["admin-products"] });
    },
    onError: (e) => toast.error(friendlyError(e)),
  });
  const list = (products.data ?? []).filter((p) => `${p.productName} ${p.productCategory}`.toLowerCase().includes(filter.toLowerCase()));

  return (
    <div>
      <PageHeader
        title="Products"
        subtitle="product-service catalog"
        action={
          <div className="flex flex-wrap gap-2">
            <button className="btn-outline" onClick={() => setModal("discount")}><Percent className="h-4 w-4" /> Discount</button>
            <button className="btn-outline" onClick={() => setModal("flat")}><Tag className="h-4 w-4" /> Flat price</button>
            <button className="btn-outline" onClick={() => setModal("bulk")}><Upload className="h-4 w-4" /> Bulk add</button>
            <button className="btn-primary" onClick={() => setModal("add")}><Plus className="h-4 w-4" /> Add product</button>
          </div>
        }
      />
      <input className="input mb-4 max-w-sm" placeholder="Filter by name or category…" value={filter} onChange={(e) => setFilter(e.target.value)} />
      {products.isError ? (
        <ErrorState error={products.error} onRetry={() => products.refetch()} />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-royal-100 text-xs text-slate-500 uppercase">
                {["", "Product", "Category", "Price", "Stock", "Expires", ""].map((h, i) => <th key={i} className="px-4 py-3 font-semibold">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {products.isLoading && <tr><td colSpan={7} className="p-4"><div className="skeleton h-8" /></td></tr>}
              {list.map((p) => (
                <tr key={p.productId} className="border-b border-royal-50 last:border-0 hover:bg-royal-50/50">
                  <td className="px-4 py-2.5 text-xl">{categoryMeta(p.productCategory).emoji}</td>
                  <td className="px-4 py-2.5 font-semibold text-royal-900">{p.productName}<span className="ml-2 font-mono text-[10px] text-slate-400">#{p.productId}</span></td>
                  <td className="px-4 py-2.5 text-slate-600">{p.productCategory}</td>
                  <td className="px-4 py-2.5 tabular-nums">{money(p.price)}</td>
                  <td className="px-4 py-2.5"><span className={`chip ${p.stock < 50 ? "bg-peach-100 text-peach-600" : "bg-royal-50 text-royal-700"}`}>{p.stock < 50 && "⚠ "}{p.stock}</span></td>
                  <td className="px-4 py-2.5 text-slate-500">{p.expirationDate ?? "—"}</td>
                  <td className="px-4 py-2.5 text-right whitespace-nowrap">
                    <button className="rounded-lg p-1.5 text-slate-400 hover:bg-royal-50 hover:text-royal-600" onClick={() => setModal(p)}><Pencil className="h-4 w-4" /></button>
                    <button className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-500" onClick={() => confirm(`Delete ${p.productName}?`) && del.mutate(p.productId!)}><Trash2 className="h-4 w-4" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Modal open={modal !== null} onClose={() => setModal(null)} wide={modal === "bulk"}
        title={modal === "add" ? "Add product" : modal === "bulk" ? "Bulk add products" : modal === "discount" ? "Apply discount" : modal === "flat" ? "Apply flat price" : "Edit product"}>
        {modal === "add" && <ProductForm onDone={() => setModal(null)} />}
        {modal === "bulk" && <BulkForm onDone={() => setModal(null)} />}
        {(modal === "discount" || modal === "flat") && <PricingForm kind={modal} onDone={() => setModal(null)} />}
        {modal && typeof modal === "object" && <ProductForm initial={modal} onDone={() => setModal(null)} />}
      </Modal>
    </div>
  );
}
