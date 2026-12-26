"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { useFleetStore } from "@/stores/fleet-store";
import type { VendorRecord } from "@/types/fleet";
import { formatINR } from "@/lib/format";
import { PageHeader } from "@/components/layout/page-header";
import { MetricTile } from "@/components/layout/metric-tile";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function VendorsPage() {
  const vendors = useFleetStore((s) => s.vendors);
  const addVendor = useFleetStore((s) => s.addVendor);
  const [open, setOpen] = React.useState(false);

  const [name, setName] = React.useState("");
  const [category, setCategory] = React.useState<VendorRecord["category"]>("Transport Partner");
  const [city, setCity] = React.useState("Chennai");
  const [gstin, setGstin] = React.useState("33AABCF1234A1Z5");
  const [contactPerson, setContactPerson] = React.useState("");
  const [phone, setPhone] = React.useState("+91 44 4012 9900");
  const [monthlySpend, setMonthlySpend] = React.useState("250000");

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const v = addVendor({
      name: name.trim(),
      category,
      city: city.trim() || "Chennai",
      gstin: gstin.trim().toUpperCase(),
      contactPerson: contactPerson.trim() || "Operations Desk",
      phone: phone.trim(),
      slaScore: 93,
      monthlySpendInr: Math.max(10000, Number(monthlySpend) || 200000),
      activeContracts: 1,
      status: "Active",
    });
    setOpen(false);
    setName("");
    toast.success(`Added vendor ${v.name}`);
  };

  const totalMonthly = vendors.reduce((s, v) => s + v.monthlySpendInr, 0);
  const avgSla = Math.round(
    vendors.reduce((s, v) => s + v.slaScore, 0) / Math.max(1, vendors.length)
  );

  return (
    <div className="flex flex-col gap-5 max-w-[1440px]">
      <PageHeader
        title="Vendor Management"
        description="Manage transport partners, regional workshops, fuel/FASTag networks, GSTIN credentials, and monthly SLA performance."
        actions={
          <Button size="sm" onClick={() => setOpen(true)}>
            <Plus className="size-3.5" strokeWidth={1.75} />
            Add vendor
          </Button>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <MetricTile label="Registered Vendors" value={vendors.length} />
        <MetricTile label="Active Contracts" value={vendors.reduce((s, v) => s + v.activeContracts, 0)} />
        <MetricTile label="Monthly Vendor Spend" value={formatINR(totalMonthly)} />
        <MetricTile label="Average SLA Score" value={`${avgSla}%`} />
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px] border-collapse">
            <thead>
              <tr className="bg-[#F8F9FB] border-b border-[#E9EBEF] text-[#737982] font-heading text-[11.5px]">
                <th className="py-2.5 px-5 font-medium">Vendor</th>
                <th className="py-2.5 px-4 font-medium">Category</th>
                <th className="py-2.5 px-4 font-medium">GSTIN</th>
                <th className="py-2.5 px-4 font-medium">Contact</th>
                <th className="py-2.5 px-4 font-medium">SLA</th>
                <th className="py-2.5 px-4 font-medium">Monthly Spend</th>
                <th className="py-2.5 px-5 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {vendors.map((v) => (
                <tr key={v.id} className="border-b border-[#F0F2F5] last:border-b-0 hover:bg-[#F8F9FB]">
                  <td className="py-2.5 px-5">
                    <div className="font-heading font-medium text-[#172B4D]">{v.name}</div>
                    <div className="text-[11.5px] text-[#737982]">{v.id} · {v.city}</div>
                  </td>
                  <td className="py-2.5 px-4 text-[#58606B]">{v.category}</td>
                  <td className="py-2.5 px-4 tabular-nums text-[#737982]">{v.gstin}</td>
                  <td className="py-2.5 px-4">
                    <div>{v.contactPerson}</div>
                    <div className="text-[11.5px] text-[#737982] tabular-nums">{v.phone}</div>
                  </td>
                  <td className="py-2.5 px-4 font-heading font-medium tabular-nums">{v.slaScore}%</td>
                  <td className="py-2.5 px-4 font-heading font-medium tabular-nums">{formatINR(v.monthlySpendInr)}</td>
                  <td className="py-2.5 px-5">
                    <StatusBadge
                      status={v.status === "Active" ? "Available" : v.status === "On Hold" ? "Delayed" : "Idle"}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add logistics vendor</DialogTitle>
            <DialogDescription>Register a transport, service, or fuel partner.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAdd} className="flex flex-col gap-3.5">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="vnd-name">Vendor name</Label>
              <Input id="vnd-name" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label>Category</Label>
                <Select value={category} onValueChange={(v) => setCategory(v as VendorRecord["category"])}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="Transport Partner">Transport Partner</SelectItem>
                      <SelectItem value="Service Workshop">Service Workshop</SelectItem>
                      <SelectItem value="Fuel & Toll">Fuel &amp; Toll</SelectItem>
                      <SelectItem value="Cold Chain Partner">Cold Chain Partner</SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="vnd-city">City</Label>
                <Input id="vnd-city" value={city} onChange={(e) => setCity(e.target.value)} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="vnd-gst">GSTIN</Label>
                <Input id="vnd-gst" value={gstin} onChange={(e) => setGstin(e.target.value)} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="vnd-spend">Monthly spend (INR)</Label>
                <Input id="vnd-spend" type="number" value={monthlySpend} onChange={(e) => setMonthlySpend(e.target.value)} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="vnd-cp">Contact person</Label>
                <Input id="vnd-cp" value={contactPerson} onChange={(e) => setContactPerson(e.target.value)} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="vnd-ph">Phone</Label>
                <Input id="vnd-ph" value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit">Add vendor</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
