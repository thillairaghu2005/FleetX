"use client";

import { useFleetStore } from "@/stores/fleet-store";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { CopilotWorkspace } from "@/components/copilot/copilot-drawer";

export default function CopilotPage() {
  const vehicles = useFleetStore((s) => s.vehicles);
  const drivers = useFleetStore((s) => s.drivers);
  const shipments = useFleetStore((s) => s.shipments);
  const routes = useFleetStore((s) => s.routes);

  return (
    <div className="flex flex-col gap-5 max-w-[1180px]">
      <PageHeader
        meta={<Badge tone="navy">Local Dataset Query Engine — No External AI API</Badge>}
        title="FleetX AI Copilot"
        description={`Query ${vehicles.length} vehicles, ${drivers.length} drivers, ${shipments.length} shipments, ${routes.length} routes, fuel logs, maintenance, and financial margins directly.`}
      />

      <Card className="h-[620px] overflow-hidden">
        <CopilotWorkspace />
      </Card>
    </div>
  );
}
