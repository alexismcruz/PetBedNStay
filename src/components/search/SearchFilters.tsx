"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { LocateFixed, Loader2, X, SlidersHorizontal, ChevronDown } from "lucide-react";
import { US_STATES } from "@/lib/utils";

// Pet type, price, tier and review filters are supported by /search but hidden here: no listing
// has that data yet, so choosing one could only ever return nothing. Add them back once it does.

export default function SearchFilters() {
  const router    = useRouter();
  const params    = useSearchParams();
  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const isNearMe = !!(params.get("lat") && params.get("lng"));

  const activeCount = [
    params.get("state"), params.get("type"), params.get("tier"),
    params.get("hasReviews"), params.get("priceMax"), params.get("petType"),
  ].filter(Boolean).length + (isNearMe ? 1 : 0);

  function update(key: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value); else next.delete(key);
    next.delete("page");
    router.push(`/search?${next.toString()}`);
  }

  function handleNearMe() {
    if (!navigator.geolocation) { setLocError(true); return; }
    setLocating(true);
    setLocError(false);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const next = new URLSearchParams(params.toString());
        next.set("lat",    pos.coords.latitude.toFixed(6));
        next.set("lng",    pos.coords.longitude.toFixed(6));
        next.set("radius", params.get("radius") ?? "25");
        next.delete("page");
        router.push(`/search?${next.toString()}`);
      },
      () => { setLocating(false); setLocError(true); },
      { timeout: 8000 },
    );
  }

  function clearNearMe() {
    const next = new URLSearchParams(params.toString());
    ["lat","lng","radius"].forEach((k) => next.delete(k));
    next.delete("page");
    router.push(`/search?${next.toString()}`);
  }

  function clearAll() { router.push("/search"); }

  const hasFilters = activeCount > 0 || !!params.get("q");

  const filterRows = (
    <div className="flex flex-wrap gap-2 items-center">
      {/* Near me */}
      {isNearMe ? (
        <div className="flex items-center gap-1 bg-o text-white text-sm font-medium px-3 py-2 rounded-lg">
          <LocateFixed className="h-3.5 w-3.5 shrink-0" />
          <select
            value={params.get("radius") ?? "25"}
            onChange={(e) => update("radius", e.target.value)}
            className="bg-transparent text-white text-sm font-medium focus:outline-none cursor-pointer"
          >
            <option value="10"  className="text-ptext">Within 10 mi</option>
            <option value="25"  className="text-ptext">Within 25 mi</option>
            <option value="50"  className="text-ptext">Within 50 mi</option>
            <option value="100" className="text-ptext">Within 100 mi</option>
          </select>
          <button onClick={clearNearMe} className="ml-1 hover:opacity-75"><X className="h-3.5 w-3.5" /></button>
        </div>
      ) : (
        <button
          onClick={handleNearMe}
          disabled={locating}
          className="flex items-center gap-1.5 text-sm border border-pborder bg-white text-ptext hover:border-g hover:text-g px-3 py-2 rounded-lg transition-colors disabled:opacity-60"
        >
          {locating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <LocateFixed className="h-3.5 w-3.5" />}
          {locating ? "Locating…" : "Near me"}
        </button>
      )}
      {locError && <span className="text-xs font-semibold text-red-600 md:text-y">Location unavailable</span>}

      {/* State */}
      <select value={params.get("state") ?? ""} onChange={(e) => update("state", e.target.value)}
        className="text-sm border border-pborder rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-g-light text-ptext">
        <option value="">All States</option>
        {US_STATES.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}
      </select>

      {/* Type */}
      <select value={params.get("type") ?? ""} onChange={(e) => update("type", e.target.value)}
        className="text-sm border border-pborder rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-g-light text-ptext">
        <option value="">All Types</option>
        <option value="HOTEL">🏨 Hotel / Kennel</option>
        <option value="SITTER">🏠 Pet Sitter</option>
        <option value="BOTH">🐾 Both</option>
      </select>

      {/* Clear all */}
      {hasFilters && (
        <button onClick={clearAll} className="text-sm text-ptext-mid md:text-white/85 md:hover:text-white underline">
          Clear all
        </button>
      )}
    </div>
  );

  return (
    <>
      {/* Mobile: collapsed toggle */}
      <div className="md:hidden">
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="flex items-center gap-2 text-sm border border-pborder bg-white text-ptext px-3 py-2 rounded-lg w-full justify-between"
        >
          <span className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4" />
            Filters{activeCount > 0 ? ` (${activeCount} active)` : ""}
          </span>
          <ChevronDown className={`h-4 w-4 transition-transform ${mobileOpen ? "rotate-180" : ""}`} />
        </button>
        {mobileOpen && (
          <div className="mt-2 p-3 bg-white border border-pborder rounded-xl shadow-sm">
            {filterRows}
          </div>
        )}
      </div>

      {/* Desktop: always visible */}
      <div className="hidden md:block">{filterRows}</div>
    </>
  );
}
