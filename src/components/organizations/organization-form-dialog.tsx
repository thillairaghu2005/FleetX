"use client";

import * as React from "react";
import { slugifyOrganizationName, type OrganizationInput } from "@/data/organizations/organizations";
import type { Organization } from "@/types/fleet";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ErrorShake } from "@/components/motion";

interface OrganizationFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingOrg?: Organization | null;
  onSubmit: (
    input: OrganizationInput,
    options: { loadSampleData: boolean }
  ) => { ok: true; organization: Organization } | { ok: false; error: string };
  onSuccess?: (org: Organization) => void;
}

const EMPTY_FORM: OrganizationInput = {
  name: "",
  slug: "",
  description: "",
  industry: "Logistics Provider",
  email: "",
  phone: "+91 44 4200 1000",
  website: "https://example.in",
  address: "",
  city: "Chennai",
  state: "Tamil Nadu",
  country: "India",
};

function buildInitialForm(editingOrg?: Organization | null): OrganizationInput {
  if (!editingOrg) return EMPTY_FORM;
  return {
    name: editingOrg.name,
    slug: editingOrg.slug,
    description: editingOrg.description,
    industry: editingOrg.industry,
    email: editingOrg.email,
    phone: editingOrg.phone,
    website: editingOrg.website,
    address: editingOrg.address,
    city: editingOrg.city,
    state: editingOrg.state,
    country: editingOrg.country,
  };
}

function OrganizationFormBody({
  editingOrg,
  onCancel,
  onSubmit,
  onSuccess,
}: {
  editingOrg?: Organization | null;
  onCancel: () => void;
  onSubmit: OrganizationFormDialogProps["onSubmit"];
  onSuccess: (org: Organization) => void;
}) {
  const [form, setForm] = React.useState<OrganizationInput>(() =>
    buildInitialForm(editingOrg)
  );
  const [slugTouched, setSlugTouched] = React.useState(Boolean(editingOrg));
  const [loadSampleData, setLoadSampleData] = React.useState(false);
  const [error, setError] = React.useState("");

  const handleNameChange = (value: string) => {
    setForm((prev) => ({
      ...prev,
      name: value,
      slug: slugTouched ? prev.slug : slugifyOrganizationName(value),
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onSubmit(form, { loadSampleData });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    onSuccess(res.organization);
  };

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {error && (
            <ErrorShake triggerKey={error} className="sm:col-span-2">
              <p
                role="alert"
                className="rounded-md bg-[#FBF2F2] border border-[#EDD5D5] px-3 py-2 text-[12.5px] text-[#8F2424]"
              >
                {error}
              </p>
            </ErrorShake>
          )}

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="org-form-name">Organization name</Label>
            <Input
              id="org-form-name"
              value={form.name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="e.g. Deccan Freight Carriers"
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="org-form-slug">Organization slug</Label>
            <Input
              id="org-form-slug"
              value={form.slug}
              onChange={(e) => {
                setSlugTouched(true);
                setForm({ ...form, slug: e.target.value });
              }}
              placeholder="deccan-freight-carriers"
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="org-form-industry">Industry</Label>
            <Input
              id="org-form-industry"
              value={form.industry}
              onChange={(e) => setForm({ ...form, industry: e.target.value })}
              placeholder="Logistics Provider"
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="org-form-email">Operations email</Label>
            <Input
              id="org-form-email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="ops@company.in"
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="org-form-phone">Phone</Label>
            <Input
              id="org-form-phone"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+91 44 4200 1000"
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="org-form-website">Website</Label>
            <Input
              id="org-form-website"
              value={form.website}
              onChange={(e) => setForm({ ...form, website: e.target.value })}
              placeholder="https://company.example.in"
            />
          </div>

          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <Label htmlFor="org-form-address">Street address</Label>
            <Input
              id="org-form-address"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="Plot 14, Industrial Estate"
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="org-form-city">City</Label>
            <Input
              id="org-form-city"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="org-form-state">State</Label>
            <Input
              id="org-form-state"
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
              required
            />
          </div>

          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <Label htmlFor="org-form-country">Country</Label>
            <Input
              id="org-form-country"
              value={form.country}
              onChange={(e) => setForm({ ...form, country: e.target.value })}
              required
            />
          </div>

          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <Label htmlFor="org-form-desc">Description</Label>
            <Textarea
              id="org-form-desc"
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Regional freight operations, hubs, and SLA focus..."
              required
            />
          </div>

          {!editingOrg && (
            <div className="sm:col-span-2 flex items-center justify-between gap-4 rounded-md bg-[#F8F9FB] border border-[#E9EBEF] px-3.5 py-2.5">
              <div>
                <p className="font-heading text-[12.5px] font-medium text-[#17191C]">
                  Load optional sample vehicles and shipments
                </p>
                <p className="text-[11.5px] text-[#737982]">
                  Leave disabled to start with an empty workspace (0 vehicles, 0 shipments).
                </p>
              </div>
              <Switch
                aria-label="Load optional sample vehicles and shipments"
                checked={loadSampleData}
                onCheckedChange={setLoadSampleData}
              />
            </div>
          )}

          <DialogFooter className="sm:col-span-2 mt-2">
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancel
            </Button>
            <Button type="submit">
              {editingOrg ? "Save changes" : "Create organization"}
            </Button>
          </DialogFooter>
        </form>
  );
}

export function OrganizationFormDialog({
  open,
  onOpenChange,
  editingOrg,
  onSubmit,
  onSuccess,
}: OrganizationFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {editingOrg ? `Edit ${editingOrg.name}` : "Create simulated organization"}
          </DialogTitle>
          <DialogDescription>
            {editingOrg
              ? "Update tenant workspace metadata stored locally in your browser."
              : "Organizations start with isolated empty vehicle and shipment datasets unless sample data is enabled."}
          </DialogDescription>
        </DialogHeader>
        {open && (
          <OrganizationFormBody
            key={editingOrg?.id ?? "create"}
            editingOrg={editingOrg}
            onCancel={() => onOpenChange(false)}
            onSubmit={onSubmit}
            onSuccess={(org) => {
              onOpenChange(false);
              onSuccess?.(org);
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
