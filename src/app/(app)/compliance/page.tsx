"use client";

import * as React from "react";
import { CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { useFleetStore } from "@/stores/fleet-store";
import { formatDate, formatINR } from "@/lib/format";
import { PageHeader } from "@/components/layout/page-header";
import { MetricTile } from "@/components/layout/metric-tile";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function CompliancePage() {
  const complianceDocs = useFleetStore((s) => s.complianceDocs);
  const fastag = useFleetStore((s) => s.fastagTransactions);
  const verifyComplianceDoc = useFleetStore((s) => s.verifyComplianceDoc);

  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");

  const filteredDocs = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return complianceDocs.filter((d) => {
      if (statusFilter !== "all" && d.verificationStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        d.entityLabel.toLowerCase().includes(q) ||
        d.docType.toLowerCase().includes(q) ||
        d.documentNumber.toLowerCase().includes(q)
      );
    });
  }, [complianceDocs, search, statusFilter]);

  const counts = React.useMemo(
    () => ({
      total: complianceDocs.length,
      verified: complianceDocs.filter((d) => d.verificationStatus === "Verified").length,
      expiring: complianceDocs.filter((d) => d.verificationStatus === "Expiring Soon").length,
      expired: complianceDocs.filter((d) => d.verificationStatus === "Expired").length,
      fastagSpend: fastag.reduce((s, t) => s + t.amountInr, 0),
    }),
    [complianceDocs, fastag]
  );

  return (
    <div className="flex flex-col gap-5 max-w-[1440px]">
      <PageHeader
        meta={<Badge tone="navy">Vahan / Parivahan / E-Way Bill Ready Schema (Demo)</Badge>}
        title="Compliance & Document Management"
        description="Monitor Indian statutory documents (RC, Insurance, Fitness, PUC, Permits, Driving Licences, E-Way Bills) and FASTag toll reconciliation."
      />

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <MetricTile label="Tracked Documents" value={counts.total} />
        <MetricTile label="Verified" value={counts.verified} />
        <MetricTile label="Expiring Within 30d" value={counts.expiring} />
        <MetricTile label="Expired" value={counts.expired} />
        <MetricTile label="FASTag Toll Spend" value={formatINR(counts.fastagSpend)} subtext={`${fastag.length} plaza logs`} />
      </div>

      <Tabs defaultValue="documents">
        <TabsList>
          <TabsTrigger value="documents">Statutory Documents ({complianceDocs.length})</TabsTrigger>
          <TabsTrigger value="fastag">FASTag &amp; Toll Ledger ({fastag.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="documents" className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search registration, driver, document number..."
              className="max-w-sm h-9 text-[13px]"
            />
            <div className="flex flex-wrap gap-1.5">
              {(["all", "Verified", "Expiring Soon", "Expired", "Pending Review"] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-md border px-2.5 py-1 text-[12px] font-heading cursor-pointer ${
                    statusFilter === st
                      ? "border-[#172B4D] bg-[#172B4D] text-white"
                      : "border-[#E9EBEF] bg-white text-[#58606B] hover:bg-[#F4F5F7]"
                  }`}
                >
                  {st === "all" ? "All" : st}
                </button>
              ))}
            </div>
          </div>

          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px] border-collapse">
                <thead>
                  <tr className="bg-[#F8F9FB] border-b border-[#E9EBEF] text-[#737982] font-heading text-[11.5px]">
                    <th className="py-2.5 px-5 font-medium">Entity</th>
                    <th className="py-2.5 px-4 font-medium">Document Type</th>
                    <th className="py-2.5 px-4 font-medium">Document Number</th>
                    <th className="py-2.5 px-4 font-medium">Expiry</th>
                    <th className="py-2.5 px-4 font-medium">Status</th>
                    <th className="py-2.5 px-5 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredDocs.map((d) => (
                    <tr key={d.id} className="border-b border-[#F0F2F5] last:border-b-0 hover:bg-[#F8F9FB]">
                      <td className="py-2.5 px-5">
                        <span className="font-heading font-medium text-[#172B4D]">{d.entityLabel}</span>
                        <span className="ml-2 text-[11px] text-[#9AA0A8]">{d.entityType}</span>
                      </td>
                      <td className="py-2.5 px-4">{d.docType}</td>
                      <td className="py-2.5 px-4 tabular-nums text-[#58606B]">{d.documentNumber}</td>
                      <td className="py-2.5 px-4 tabular-nums text-[#58606B]">
                        {formatDate(d.expiryDate)}{" "}
                        <span className="text-[11px] text-[#9AA0A8]">
                          ({d.daysRemaining < 0 ? `${Math.abs(d.daysRemaining)}d overdue` : `${d.daysRemaining}d left`})
                        </span>
                      </td>
                      <td className="py-2.5 px-4">
                        <StatusBadge
                          status={
                            d.verificationStatus === "Verified"
                              ? "Available"
                              : d.verificationStatus === "Expired"
                              ? "Delayed"
                              : "Idle"
                          }
                        />{" "}
                        <span className="ml-1 text-[12px] text-[#58606B]">{d.verificationStatus}</span>
                      </td>
                      <td className="py-2.5 px-5 text-right">
                        {d.verificationStatus !== "Verified" && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              verifyComplianceDoc(d.id);
                              toast.success(`Verified ${d.docType} (${d.entityLabel})`);
                            }}
                          >
                            <CheckCircle2 className="size-3.5" strokeWidth={1.75} />
                            Verify
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="fastag">
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px] border-collapse">
                <thead>
                  <tr className="bg-[#F8F9FB] border-b border-[#E9EBEF] text-[#737982] font-heading text-[11.5px]">
                    <th className="py-2.5 px-5 font-medium">Transaction</th>
                    <th className="py-2.5 px-4 font-medium">Vehicle</th>
                    <th className="py-2.5 px-4 font-medium">Toll Plaza</th>
                    <th className="py-2.5 px-4 font-medium">Route</th>
                    <th className="py-2.5 px-4 font-medium">Amount</th>
                    <th className="py-2.5 px-5 font-medium">Reconciliation</th>
                  </tr>
                </thead>
                <tbody>
                  {fastag.slice(0, 30).map((f) => (
                    <tr key={f.id} className="border-b border-[#F0F2F5] last:border-b-0">
                      <td className="py-2.5 px-5 font-heading font-medium">{f.id}</td>
                      <td className="py-2.5 px-4 font-heading text-[#172B4D]">{f.registrationNumber}</td>
                      <td className="py-2.5 px-4">{f.plazaName}</td>
                      <td className="py-2.5 px-4 text-[#737982]">{f.routeId}</td>
                      <td className="py-2.5 px-4 tabular-nums font-medium">{formatINR(f.amountInr)}</td>
                      <td className="py-2.5 px-5">
                        <StatusBadge status={f.reconciled ? "Completed" : "Pending"} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
