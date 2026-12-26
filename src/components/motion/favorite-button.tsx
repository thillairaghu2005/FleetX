"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { Bookmark } from "lucide-react";
import { create } from "zustand";
import { cn } from "@/lib/utils";
import { FX_SPRING_TACTILE } from "./motion-tokens";

const FAV_KEY = "fleetx-favorites-v1";

interface FavoritesStore {
  ids: string[];
  hydrated: boolean;
  hydrate: () => void;
  toggle: (key: string) => boolean;
}

export const useFavoritesStore = create<FavoritesStore>((set, get) => ({
  ids: [],
  hydrated: false,
  hydrate: () => {
    if (typeof window === "undefined" || get().hydrated) return;
    try {
      const raw = window.localStorage.getItem(FAV_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          set({ ids: parsed.filter((x) => typeof x === "string"), hydrated: true });
          return;
        }
      }
    } catch {
      // Ignore corrupt favorites
    }
    set({ hydrated: true });
  },
  toggle: (key) => {
    const exists = get().ids.includes(key);
    const next = exists ? get().ids.filter((id) => id !== key) : [...get().ids, key];
    set({ ids: next });
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(FAV_KEY, JSON.stringify(next));
      } catch {
        // Ignore quota errors
      }
    }
    return !exists;
  },
}));

export function FavoriteButton({
  itemKey,
  label = "Bookmark item",
  onToggle,
  className,
}: {
  itemKey: string;
  label?: string;
  onToggle?: (bookmarked: boolean) => void;
  className?: string;
}) {
  const hydrate = useFavoritesStore((s) => s.hydrate);
  const active = useFavoritesStore((s) => s.ids.includes(itemKey));
  const toggle = useFavoritesStore((s) => s.toggle);

  React.useEffect(() => {
    hydrate();
  }, [hydrate]);

  return (
    <motion.button
      type="button"
      aria-label={active ? `Remove bookmark: ${label}` : label}
      aria-pressed={active}
      whileTap={{ scale: 0.85 }}
      onClick={(e) => {
        e.stopPropagation();
        const next = toggle(itemKey);
        onToggle?.(next);
      }}
      className={cn(
        "inline-flex size-7 items-center justify-center rounded-md transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#172B4D]/25",
        active
          ? "bg-[#EEF2F7] text-[#172B4D]"
          : "text-[#9AA0A8] hover:bg-[#F2F4F7] hover:text-[#58606B]",
        className
      )}
    >
      <motion.span
        key={active ? "on" : "off"}
        initial={{ scale: active ? 0.65 : 0.9 }}
        animate={{ scale: 1 }}
        transition={FX_SPRING_TACTILE}
        className="inline-flex items-center justify-center"
      >
        <Bookmark
          className="size-3.5"
          strokeWidth={1.75}
          fill={active ? "currentColor" : "none"}
        />
      </motion.span>
    </motion.button>
  );
}
