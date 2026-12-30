"use client";

import { MapPin } from "lucide-react";
import { useEffect, useRef, useState, type InputHTMLAttributes } from "react";
import { api } from "@/services/api";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "onChange" | "value"> & {
  value: string;
  onValue: (v: string) => void;
};

/** Text input with address suggestions when a location provider is configured (otherwise a plain input). */
export function LocationInput({ value, onValue, ...props }: Props) {
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const enabled = useRef(true);

  useEffect(() => {
    if (!open || !enabled.current || value.trim().length < 3) {
      setSuggestions([]);
      return;
    }
    let active = true;
    const timer = setTimeout(() => {
      api<{ configured: boolean; suggestions: string[] }>(`/api/locations?q=${encodeURIComponent(value)}`)
        .then((d) => {
          enabled.current = d.configured;
          if (active) setSuggestions(d.suggestions);
        })
        .catch(() => active && setSuggestions([]));
    }, 300);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [value, open]);

  return (
    <span className="relative block w-full min-w-0">
      <input
        {...props}
        value={value}
        autoComplete="off"
        onChange={(e) => {
          onValue(e.target.value);
          setOpen(true);
        }}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
      />
      {open && suggestions.length > 0 && (
        <ul className="absolute left-0 top-full z-30 mt-2 w-max min-w-full max-w-[80vw] overflow-hidden rounded-2xl bg-white p-1 text-left shadow-pill">
          {suggestions.map((s) => (
            <li key={s}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onValue(s);
                  setOpen(false);
                }}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm hover:bg-mist"
              >
                <MapPin className="h-3.5 w-3.5 shrink-0 text-swift" /> {s}
              </button>
            </li>
          ))}
        </ul>
      )}
    </span>
  );
}
