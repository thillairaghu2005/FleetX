"use client";

import * as React from "react";
import { Pencil, Plus, Search, Trash2, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { ENTERPRISE_ROLES, hasUiPermission } from "@/lib/auth/permissions";
import { useFleetStore } from "@/stores/fleet-store";
import { formatDate } from "@/lib/format";
import type { EnterpriseRole, MembershipStatus, OrganizationMember } from "@/types/fleet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ClearableInput, ErrorShake } from "@/components/motion";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function OrganizationMembersPanel({
  organizationId,
  organizationName,
}: {
  organizationId: string;
  organizationName: string;
}) {
  const membersByOrg = useFleetStore((s) => s.membersByOrg);
  const userRole = useFleetStore((s) => s.userRole);
  const addOrganizationMember = useFleetStore((s) => s.addOrganizationMember);
  const updateOrganizationMember = useFleetStore((s) => s.updateOrganizationMember);
  const removeOrganizationMember = useFleetStore((s) => s.removeOrganizationMember);

  const canManageMembers = hasUiPermission(userRole, "members:manage");
  const members = React.useMemo(
    () => membersByOrg[organizationId] ?? [],
    [membersByOrg, organizationId]
  );

  const [search, setSearch] = React.useState("");
  const [roleFilter, setRoleFilter] = React.useState<string>("all");
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<OrganizationMember | null>(null);
  const [removeTarget, setRemoveTarget] = React.useState<OrganizationMember | null>(null);

  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [role, setRole] = React.useState<EnterpriseRole>("Dispatcher");
  const [status, setStatus] = React.useState<MembershipStatus>("Active");
  const [error, setError] = React.useState("");

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return members.filter((m) => {
      if (roleFilter !== "all" && m.role !== roleFilter) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.role.toLowerCase().includes(q)
      );
    });
  }, [members, search, roleFilter]);

  const openCreate = () => {
    setEditing(null);
    setName("");
    setEmail("");
    setRole("Dispatcher");
    setStatus("Active");
    setError("");
    setDialogOpen(true);
  };

  const openEdit = (m: OrganizationMember) => {
    setEditing(m);
    setName(m.name);
    setEmail(m.email);
    setRole(m.role);
    setStatus(m.membershipStatus);
    setError("");
    setDialogOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (editing) {
      const res = updateOrganizationMember(organizationId, editing.id, {
        name,
        email,
        role,
        membershipStatus: status,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      toast.success(`Updated member ${res.member.name}`);
    } else {
      const res = addOrganizationMember(organizationId, {
        name,
        email,
        role,
        membershipStatus: status,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      toast.success(`Added member ${res.member.name}`);
    }
    setDialogOpen(false);
  };

  return (
    <Card>
      <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <CardTitle>Organization members ({members.length})</CardTitle>
            <Badge tone="neutral">Demo Access · Simulated Roles</Badge>
          </div>
          <CardDescription>
            Simulated memberships for {organizationName}. Changes persist locally in browser storage.
          </CardDescription>
        </div>
        <Button
          size="sm"
          onClick={openCreate}
          disabled={!canManageMembers}
          title={!canManageMembers ? "Switch to Admin role to manage members" : undefined}
        >
          <Plus className="size-3.5" strokeWidth={1.75} />
          Add demo member
        </Button>
      </CardHeader>

      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px]">
            <Search
              className="pointer-events-none absolute left-2.5 top-2.5 size-3.5 text-[#737982]"
              strokeWidth={1.75}
            />
            <ClearableInput
              value={search}
              onValueChange={setSearch}
              placeholder="Search members by name, email, role..."
              className="h-8 pl-8 text-[12.5px]"
            />
          </div>
          <Select value={roleFilter} onValueChange={setRoleFilter}>
            <SelectTrigger aria-label="Filter members by role" className="h-8 w-[205px] text-[12.5px]">
              <SelectValue placeholder="Filter role" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="all">All simulated roles</SelectItem>
                {ENTERPRISE_ROLES.map((r) => (
                  <SelectItem key={r} value={r}>
                    {r}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>

        <div className="overflow-x-auto rounded-md border border-[#E9EBEF]">
          <table className="w-full text-left text-[12.5px] border-collapse">
            <thead>
              <tr className="bg-[#F8F9FB] border-b border-[#E9EBEF] text-[#737982] font-heading text-[11.5px]">
                <th className="py-2.5 px-3.5 font-medium">Member</th>
                <th className="py-2.5 px-3.5 font-medium">Simulated Role</th>
                <th className="py-2.5 px-3.5 font-medium">Status</th>
                <th className="py-2.5 px-3.5 font-medium">Joined</th>
                <th className="py-2.5 px-3.5 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-[#737982]">
                    No matching organization members.
                  </td>
                </tr>
              ) : (
                filtered.map((member) => (
                  <tr key={member.id} className="border-b border-[#F0F2F5] last:border-b-0">
                    <td className="py-2.5 px-3.5">
                      <p className="font-heading font-medium text-[#17191C]">{member.name}</p>
                      <p className="text-[11.5px] text-[#737982]">{member.email}</p>
                    </td>
                    <td className="py-2.5 px-3.5">
                      <Select
                        value={member.role}
                        disabled={!canManageMembers}
                        onValueChange={(nextRole) => {
                          const res = updateOrganizationMember(organizationId, member.id, {
                            role: nextRole as EnterpriseRole,
                          });
                          if (res.ok) {
                            toast.success(`Assigned ${nextRole} to ${member.name}`);
                          }
                        }}
                      >
                        <SelectTrigger aria-label={`Role for ${member.name}`} className="h-7 w-[190px] text-[12px]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            {ENTERPRISE_ROLES.map((r) => (
                              <SelectItem key={r} value={r}>
                                {r}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    </td>
                    <td className="py-2.5 px-3.5">
                      <button
                        type="button"
                        disabled={!canManageMembers}
                        onClick={() => {
                          const nextStatus: MembershipStatus =
                            member.membershipStatus === "Active" ? "Inactive" : "Active";
                          const res = updateOrganizationMember(organizationId, member.id, {
                            membershipStatus: nextStatus,
                          });
                          if (res.ok) {
                            toast.success(`${member.name} marked ${nextStatus}`);
                          }
                        }}
                        className="cursor-pointer disabled:cursor-not-allowed"
                      >
                        <Badge tone={member.membershipStatus === "Active" ? "success" : "muted"}>
                          {member.membershipStatus}
                        </Badge>
                      </button>
                    </td>
                    <td className="py-2.5 px-3.5 tabular-nums text-[#737982]">
                      {formatDate(member.joinedAt)}
                    </td>
                    <td className="py-2.5 px-3.5">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          disabled={!canManageMembers}
                          aria-label={`Edit member ${member.name}`}
                          onClick={() => openEdit(member)}
                        >
                          <Pencil className="size-3.5" strokeWidth={1.75} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          disabled={!canManageMembers}
                          aria-label={`Remove member ${member.name}`}
                          onClick={() => setRemoveTarget(member)}
                        >
                          <Trash2 className="size-3.5 text-[#8F2424]" strokeWidth={1.75} />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <p className="text-[11.5px] text-[#737982] flex items-center gap-1.5">
          <UserCheck className="size-3.5 shrink-0" strokeWidth={1.75} />
          Frontend-only role simulation: browser role switches demonstrate product workflows and do not enforce server security.
        </p>
      </CardContent>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit member" : "Add demo member"}</DialogTitle>
            <DialogDescription>
              Assign a simulated role inside {organizationName}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="flex flex-col gap-3.5">
            {error && (
              <ErrorShake triggerKey={error}>
                <p
                  role="alert"
                  className="rounded-md bg-[#FBF2F2] border border-[#EDD5D5] px-3 py-2 text-[12.5px] text-[#8F2424]"
                >
                  {error}
                </p>
              </ErrorShake>
            )}
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="mem-name">Full name</Label>
              <Input
                id="mem-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Arvind Narayan"
                required
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="mem-email">Email</Label>
              <Input
                id="mem-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="arvind@company.in"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label>Simulated Role</Label>
                <Select value={role} onValueChange={(v) => setRole(v as EnterpriseRole)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {ENTERPRISE_ROLES.map((r) => (
                        <SelectItem key={r} value={r}>
                          {r}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>Membership Status</Label>
                <Select value={status} onValueChange={(v) => setStatus(v as MembershipStatus)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="Active">Active</SelectItem>
                      <SelectItem value="Inactive">Inactive</SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter className="mt-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">{editing ? "Save member" : "Add member"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(removeTarget)}
        onOpenChange={(o) => !o && setRemoveTarget(null)}
        title={`Remove ${removeTarget?.name ?? "member"}?`}
        description={`This removes ${removeTarget?.name ?? "the member"} from ${organizationName}.`}
        confirmLabel="Remove member"
        destructive
        onConfirm={() => {
          if (removeTarget) {
            removeOrganizationMember(organizationId, removeTarget.id);
            toast.success(`Removed ${removeTarget.name}`);
          }
        }}
      />
    </Card>
  );
}
