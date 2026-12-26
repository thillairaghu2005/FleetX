"use client";

import * as React from "react";
import { Download, Search } from "lucide-react";
import { toast } from "sonner";
import { useFleetStore } from "@/stores/fleet-store";
import type { CustomerComplaint } from "@/types/fleet";
import { formatDate, formatDateTime, formatINR, formatNumber } from "@/lib/format";
import { PageHeader } from "@/components/layout/page-header";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { escapeHtml } from "@/lib/security/sanitize";
import { downloadPodReceipt } from "@/components/pod/pod-capture-dialog";

function downloadGstInvoice(shipmentId: string, customerName: string, valueInr: number, origin: string, destination: string) {
  const freight = Math.round(valueInr * 0.048);
  const gst = Math.round(freight * 0.18);
  const html = `<!doctype html><html><head><meta charset="utf-8"/><title>GST Invoice ${shipmentId}</title>
  <style>body{font-family:sans-serif;padding:32px;max-width:680px;margin:0 auto;color:#17191C}h1{color:#172B4D;font-size:20px}table{width:100%;border-collapse:collapse;margin-top:20px}th,td{border:1px solid #E9EBEF;padding:10px;text-align:left;font-size:13px}th{background:#F8F9FB}</style></head>
  <body><h1>FleetX Logistics Pvt. Ltd. — GST Tax Invoice (Demo)</h1>
  <p><strong>Invoice For:</strong> ${escapeHtml(customerName)}<br/><strong>Shipment / E-Way Ref:</strong> ${escapeHtml(shipmentId)} (${escapeHtml(origin)} to ${escapeHtml(destination)})</p>
  <table><tr><th>Description</th><th>HSN/SAC</th><th>Amount (INR)</th></tr>
  <tr><td>Road Freight &amp; Linehaul Charges</td><td>996511</td><td>₹${freight.toLocaleString("en-IN")}</td></tr>
  <tr><td>IGST / CGST+SGST (18%)</td><td>—</td><td>₹${gst.toLocaleString("en-IN")}</td></tr>
  <tr><th>Total Payable</th><th></th><th>₹${(freight + gst).toLocaleString("en-IN")}</th></tr></table></body></html>`;
  const blob = new Blob([html], { type: "text/html;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `fleetx-gst-invoice-${shipmentId}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function CustomerPortalPage() {
  const shipments = useFleetStore((s) => s.shipments);
  const proofsOfDelivery = useFleetStore((s) => s.proofsOfDelivery);
  const complaints = useFleetStore((s) => s.complaints);
  const submitComplaint = useFleetStore((s) => s.submitComplaint);

  const [trackingQuery, setTrackingQuery] = React.useState("SHP-1001");
  const [issueType, setIssueType] = React.useState<CustomerComplaint["issueType"]>("Delivery Delay");
  const [issueDesc, setIssueDesc] = React.useState("");

  const shipment = React.useMemo(() => {
    const q = trackingQuery.trim().toLowerCase();
    return (
      shipments.find(
        (s) =>
          s.id.toLowerCase() === q || s.trackingNumber.toLowerCase() === q
      ) ?? shipments[0]
    );
  }, [shipments, trackingQuery]);

  const pod = proofsOfDelivery.find((p) => p.shipmentId === shipment?.id);

  const handleComplaint = (e: React.FormEvent) => {
    e.preventDefault();
    if (!shipment || !issueDesc.trim()) return;
    const c = submitComplaint({
      shipmentId: shipment.id,
      customerName: shipment.customerName,
      issueType,
      description: issueDesc.trim(),
    });
    setIssueDesc("");
    toast.success(`Support ticket ${c.id} submitted`);
  };

  return (
    <div className="flex flex-col gap-5 max-w-[1440px]">
      <PageHeader
        meta={<Badge tone="navy">Self-Service Consignee Experience</Badge>}
        title="Customer Portal"
        description="Look up tracking numbers, inspect delivery milestones, download GST-ready invoices and digital PODs, or raise delivery complaints."
      />

      {/* Tracking Lookup */}
      <Card>
        <CardContent className="pt-5 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1 max-w-md">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-[#9AA0A8]"
              strokeWidth={1.75}
            />
            <Input
              value={trackingQuery}
              onChange={(e) => setTrackingQuery(e.target.value)}
              placeholder="Enter Shipment ID (SHP-1001) or Tracking Number (FX2026001001)"
              className="pl-9"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {["SHP-1001", "SHP-1050", "SHP-1460"].map((sample) => (
              <Button
                key={sample}
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setTrackingQuery(sample)}
              >
                {sample}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {shipment && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Card className="lg:col-span-2">
            <CardHeader>
              <div>
                <div className="flex items-center gap-2">
                  <CardTitle>{shipment.id} — {shipment.origin} to {shipment.destination}</CardTitle>
                  <StatusBadge status={shipment.status} />
                </div>
                <CardDescription>
                  Tracking {shipment.trackingNumber} · {shipment.customerName}
                </CardDescription>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    downloadGstInvoice(
                      shipment.id,
                      shipment.customerName,
                      shipment.valueInr,
                      shipment.origin,
                      shipment.destination
                    );
                    toast.success(`Downloaded GST invoice for ${shipment.id}`);
                  }}
                >
                  <Download className="size-3.5" strokeWidth={1.75} />
                  GST Invoice
                </Button>
                {pod && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => downloadPodReceipt(pod, shipment)}
                  >
                    <Download className="size-3.5" strokeWidth={1.75} />
                    POD Receipt
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 text-[13px]">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-md bg-[#F8F9FB] p-3.5">
                <div>
                  <p className="text-[11px] text-[#737982]">Expected Delivery</p>
                  <p className="font-heading font-medium tabular-nums">{formatDate(shipment.expectedDeliveryDate)}</p>
                </div>
                <div>
                  <p className="text-[11px] text-[#737982]">Cargo Weight</p>
                  <p className="font-medium tabular-nums">{formatNumber(shipment.weightKg)} kg</p>
                </div>
                <div>
                  <p className="text-[11px] text-[#737982]">Cargo Value</p>
                  <p className="font-medium tabular-nums">{formatINR(shipment.valueInr)}</p>
                </div>
                <div>
                  <p className="text-[11px] text-[#737982]">POD Status</p>
                  <p className="font-medium">{pod ? `Captured (${pod.id})` : "Pending delivery"}</p>
                </div>
              </div>

              <div>
                <p className="font-heading text-[12.5px] font-semibold text-[#17191C] mb-2">
                  Shipment Tracking Timeline
                </p>
                <div className="flex flex-col gap-2">
                  {shipment.timeline.map((ev) => (
                    <div key={ev.id} className="flex items-start justify-between rounded bg-[#F8F9FB] px-3 py-2 text-[12px]">
                      <div>
                        <span className="font-heading font-medium text-[#17191C]">{ev.status}</span>
                        <span className="mx-1.5 text-[#CBD1D9]">·</span>
                        <span className="text-[#58606B]">{ev.location}</span>
                        <p className="text-[#737982] mt-0.5">{ev.note}</p>
                      </div>
                      <span className="text-[11px] text-[#9AA0A8] tabular-nums shrink-0">
                        {formatDateTime(ev.timestampIso)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Raise Complaint & Recent Tickets */}
          <div className="flex flex-col gap-4">
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Raise delivery complaint</CardTitle>
                  <CardDescription>Report delay, damage, or billing questions for {shipment.id}</CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleComplaint} className="flex flex-col gap-3">
                  <div className="flex flex-col gap-1.5">
                    <Label>Issue category</Label>
                    <Select
                      value={issueType}
                      onValueChange={(v) => setIssueType(v as CustomerComplaint["issueType"])}
                    >
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          <SelectItem value="Delivery Delay">Delivery Delay</SelectItem>
                          <SelectItem value="Damaged Cargo">Damaged Cargo</SelectItem>
                          <SelectItem value="Missing POD">Missing POD</SelectItem>
                          <SelectItem value="Billing Query">Billing Query</SelectItem>
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="cmp-desc">Description</Label>
                    <Textarea
                      id="cmp-desc"
                      value={issueDesc}
                      onChange={(e) => setIssueDesc(e.target.value)}
                      placeholder="Describe the delivery issue..."
                    />
                  </div>
                  <Button type="submit" size="sm">Submit complaint</Button>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Customer tickets ({complaints.length})</CardTitle>
                  <CardDescription>Recent consignee support requests</CardDescription>
                </div>
              </CardHeader>
              <CardContent className="flex flex-col gap-2">
                {complaints.slice(0, 5).map((c) => (
                  <div key={c.id} className="rounded-md bg-[#F8F9FB] px-3 py-2 text-[12px]">
                    <div className="flex items-center justify-between">
                      <span className="font-heading font-medium text-[#172B4D]">
                        {c.id} · {c.shipmentId}
                      </span>
                      <StatusBadge status={c.status === "Resolved" ? "Completed" : "Delayed"} />
                    </div>
                    <p className="text-[#58606B] mt-0.5">{c.issueType}: {c.description}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
