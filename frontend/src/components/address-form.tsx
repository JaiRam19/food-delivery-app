"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { MapPin, Search } from "lucide-react";
import { useState } from "react";
import { Field, Spinner } from "./ui";
import { toast } from "./ui/toast";
import { friendlyError } from "@/lib/api";
import { addressApi } from "@/lib/services";
import type { AddressDto, ZipcodeResult } from "@/lib/types";

/** Add / edit an address. "Lookup" calls address-service -> external zipcode API to auto-fill city/state. */
export function AddressForm({ userId, initial, onDone }: { userId: number; initial?: AddressDto; onDone: (a: AddressDto) => void }) {
  const qc = useQueryClient();
  const [a, setA] = useState<AddressDto>(
    initial ?? { addressKey: { userId }, fullAddress: "", city: "", state: "", zipCode: "", country: "India" },
  );
  const [matches, setMatches] = useState<ZipcodeResult[]>([]);

  const lookup = useMutation({
    mutationFn: () => addressApi.searchZipcode(a.zipCode),
    onSuccess: (res) => {
      const list = Array.isArray(res.results) ? [] : Object.values(res.results).flat();
      setMatches(list);
      if (list[0]) setA((x) => ({ ...x, city: list[0].cityEn ?? list[0].city, state: list[0].stateEn ?? list[0].state }));
      else toast.info("No match for that zipcode");
    },
    onError: (e) => toast.error(friendlyError(e)),
  });

  const save = useMutation({
    mutationFn: () => (initial?.addressKey.addressId ? addressApi.update(initial.addressKey.addressId, a) : addressApi.add(a)),
    onSuccess: (saved) => {
      toast.success("Address saved");
      qc.invalidateQueries({ queryKey: ["addresses", userId] });
      onDone(saved);
    },
    onError: (e) => toast.error(friendlyError(e)),
  });

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
    >
      <Field label="Street / house / landmark">
        <textarea required rows={2} className="input" value={a.fullAddress} onChange={(e) => setA({ ...a, fullAddress: e.target.value })} />
      </Field>
      <div className="grid grid-cols-[1fr_auto] items-end gap-2">
        <Field label="Zipcode">
          <input required className="input" value={a.zipCode} onChange={(e) => setA({ ...a, zipCode: e.target.value })} />
        </Field>
        <button type="button" className="btn-outline" disabled={!a.zipCode || lookup.isPending} onClick={() => lookup.mutate()}>
          {lookup.isPending ? <Spinner className="h-4 w-4" /> : <Search className="h-4 w-4" />} Lookup
        </button>
      </div>
      {matches.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {matches.slice(0, 6).map((m, i) => (
            <button type="button" key={i} className="chip bg-royal-50 text-royal-700 hover:bg-royal-100" onClick={() => setA({ ...a, city: m.cityEn ?? m.city, state: m.stateEn ?? m.state })}>
              <MapPin className="h-3 w-3" /> {m.cityEn ?? m.city}, {m.stateEn ?? m.state}
            </button>
          ))}
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="City">
          <input required className="input" value={a.city} onChange={(e) => setA({ ...a, city: e.target.value })} />
        </Field>
        <Field label="State">
          <input required className="input" value={a.state} onChange={(e) => setA({ ...a, state: e.target.value })} />
        </Field>
        <Field label="Country">
          <input required className="input" value={a.country} onChange={(e) => setA({ ...a, country: e.target.value })} />
        </Field>
      </div>
      <div className="flex justify-end">
        <button className="btn-primary" disabled={save.isPending}>
          {save.isPending && <Spinner className="h-4 w-4 text-white" />} Save address
        </button>
      </div>
    </form>
  );
}
