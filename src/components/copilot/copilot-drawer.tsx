"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Send, Sparkles, X } from "lucide-react";
import { useFleetStore } from "@/stores/fleet-store";
import { answerCopilotQuery, type CopilotResponse } from "@/data/intelligence";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const SUGGESTED_COPILOT_PROMPTS = [
  "Which vehicles have the highest maintenance costs?",
  "Show shipments delayed today.",
  "Which drivers have the best delivery performance?",
  "Identify routes with excessive fuel consumption.",
  "Which vehicles are underutilized?",
  "Summarize this month's fleet performance.",
  "What are our operating margins and cost per km?",
];

interface ChatTurn {
  id: string;
  query: string;
  response: CopilotResponse;
}

export function CopilotWorkspace({
  onNavigate,
  compact = false,
}: {
  onNavigate?: () => void;
  compact?: boolean;
}) {
  const vehicles = useFleetStore((s) => s.vehicles);
  const drivers = useFleetStore((s) => s.drivers);
  const shipments = useFleetStore((s) => s.shipments);
  const routes = useFleetStore((s) => s.routes);
  const maintenance = useFleetStore((s) => s.maintenance);
  const fuel = useFleetStore((s) => s.fuel);
  const incidents = useFleetStore((s) => s.incidents);
  const fuelAnomalies = useFleetStore((s) => s.fuelAnomalies);
  const fastag = useFleetStore((s) => s.fastagTransactions);

  const [input, setInput] = React.useState("");
  const [turns, setTurns] = React.useState<ChatTurn[]>(() => [
    {
      id: "init-1",
      query: "Summarize this month's fleet performance.",
      response: answerCopilotQuery("Summarize this month's fleet performance.", {
        vehicles,
        drivers,
        shipments,
        routes,
        maintenance,
        fuel,
        incidents,
        fuelAnomalies,
        fastag,
      }),
    },
  ]);

  const ask = (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    const response = answerCopilotQuery(trimmed, {
      vehicles,
      drivers,
      shipments,
      routes,
      maintenance,
      fuel,
      incidents,
      fuelAnomalies,
      fastag,
    });
    setTurns((prev) => [...prev, { id: `t-${Date.now()}`, query: trimmed, response }]);
    setInput("");
  };

  return (
    <div className="flex h-full flex-col">
      {/* Suggested queries */}
      <div className="border-b border-[#E9EBEF] bg-[#F8F9FB] px-4 py-3">
        <p className="font-heading text-[11px] font-medium text-[#737982] mb-2">
          Suggested operational queries
        </p>
        <div className="flex flex-wrap gap-1.5">
          {SUGGESTED_COPILOT_PROMPTS.slice(0, compact ? 4 : 7).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => ask(p)}
              className="rounded-md border border-[#E9EBEF] bg-white px-2.5 py-1 text-[11.5px] text-[#17191C] hover:border-[#172B4D] hover:bg-[#EEF2F7] transition-colors cursor-pointer text-left"
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* Conversation feed */}
      <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
        {turns.map((turn) => (
          <div key={turn.id} className="flex flex-col gap-2">
            <div className="self-end rounded-lg bg-[#172B4D] px-3.5 py-2 text-[12.5px] text-white max-w-[85%]">
              {turn.query}
            </div>
            <div className="rounded-lg border border-[#E9EBEF] bg-white p-3.5">
              <p className="font-heading text-[13.5px] font-semibold text-[#17191C]">
                {turn.response.title}
              </p>
              <p className="mt-1 text-[12.5px] text-[#58606B]">
                {turn.response.summary}
              </p>
              {turn.response.bullets.length > 0 && (
                <ul className="mt-2.5 flex flex-col gap-1.5">
                  {turn.response.bullets.map((b, i) => (
                    <li
                      key={i}
                      className="rounded bg-[#F8F9FB] px-2.5 py-1.5 text-[12px] text-[#17191C] tabular-nums"
                    >
                      {b}
                    </li>
                  ))}
                </ul>
              )}
              {turn.response.links.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {turn.response.links.map((lnk) => (
                    <Link
                      key={lnk.href}
                      href={lnk.href}
                      onClick={() => onNavigate?.()}
                      className="inline-flex items-center gap-1 rounded-md border border-[#E9EBEF] bg-[#F8F9FB] px-2.5 py-1 text-[11.5px] font-heading font-medium text-[#172B4D] hover:bg-[#EEF2F7]"
                    >
                      {lnk.label}
                      <ArrowRight className="size-3" strokeWidth={1.75} />
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Input form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(input);
        }}
        className="border-t border-[#E9EBEF] bg-white p-3 flex items-center gap-2"
      >
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about delays, vehicles, drivers, fuel, routes, or margins..."
          className="h-9 text-[13px]"
        />
        <Button type="submit" size="sm" aria-label="Send query">
          <Send className="size-3.5" strokeWidth={1.75} />
        </Button>
      </form>
    </div>
  );
}

export function GlobalCopilotDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-[#17191C]/25"
        onClick={onClose}
      />
      <aside
        aria-label="FleetX AI Copilot"
        className="relative z-10 flex h-full w-full max-w-[440px] flex-col border-l border-[#E9EBEF] bg-white shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-[#E9EBEF] px-4 py-3">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="size-4 text-[#172B4D] shrink-0" strokeWidth={1.75} />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="font-heading text-[14px] font-semibold text-[#17191C]">
                  FleetX AI Copilot
                </h2>
                <Badge tone="neutral">Local Dataset Query</Badge>
              </div>
              <p className="text-[11px] text-[#737982] truncate">
                Structured answers from live demo data
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close Copilot"
            onClick={onClose}
            className="rounded-md p-1.5 text-[#737982] hover:bg-[#F2F4F7] hover:text-[#17191C] cursor-pointer"
          >
            <X className="size-4" strokeWidth={1.75} />
          </button>
        </div>
        <div className="flex-1 min-h-0">
          <CopilotWorkspace onNavigate={onClose} compact />
        </div>
      </aside>
    </div>
  );
}
