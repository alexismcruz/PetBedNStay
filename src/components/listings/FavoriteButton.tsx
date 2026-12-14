"use client";

import { useState, useSyncExternalStore } from "react";
import { Heart } from "lucide-react";
import { cn } from "@/lib/utils";

const KEY = "pbs_favorites";

function getFavorites(): string[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
}

const CHANGED = "pbs-favorites-changed";

function saveFavorites(ids: string[]) {
  localStorage.setItem(KEY, JSON.stringify(ids));
  window.dispatchEvent(new Event(CHANGED));
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGED, onChange);
  window.addEventListener("storage", onChange); // changes made in other tabs
  return () => {
    window.removeEventListener(CHANGED, onChange);
    window.removeEventListener("storage", onChange);
  };
}

interface Props {
  listingId: string;
  className?: string;
}

export default function FavoriteButton({ listingId, className }: Props) {
  const saved = useSyncExternalStore(subscribe, () => getFavorites().includes(listingId), () => false);
  const [pop, setPop] = useState(false);

  function toggle(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    const current = getFavorites();
    const next = current.includes(listingId)
      ? current.filter((id) => id !== listingId)
      : [...current, listingId];
    saveFavorites(next);
    setPop(true);
    setTimeout(() => setPop(false), 800);
  }

  return (
    <button
      onClick={toggle}
      aria-label={saved ? "Remove from saved" : "Save listing"}
      className={cn(
        "flex items-center justify-center rounded-full w-8 h-8 shadow-sm transition-all duration-200",
        saved
          ? "bg-red-500 text-white"
          : "bg-white/90 text-stone-400 hover:text-red-400",
        pop && "scale-125",
        className,
      )}
    >
      <Heart className={cn("h-4 w-4 transition-all", saved && "fill-current")} />
    </button>
  );
}
