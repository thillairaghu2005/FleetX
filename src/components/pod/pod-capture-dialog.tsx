"use client";

import * as React from "react";
import { toast } from "sonner";
import type { ProofOfDelivery, Shipment } from "@/types/fleet";
import { useFleetStore } from "@/stores/fleet-store";
import { CITY_MAP } from "@/data/geo";
import {
  escapeHtml,
  isSafeImageDataUrl,
  validateUploadFile,
} from "@/lib/security/sanitize";
import { podSchema, validateWithSchema } from "@/lib/validation/schemas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function downloadPodReceipt(pod: ProofOfDelivery, shipment?: Shipment) {
  const safeSig = isSafeImageDataUrl(pod.signatureDataUrl) ? pod.signatureDataUrl : "";
  const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>FleetX POD Receipt - ${escapeHtml(pod.id)}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #17191C; padding: 32px; max-width: 720px; margin: 0 auto; }
  .header { display: flex; justify-content: space-between; border-bottom: 2px solid #172B4D; padding-bottom: 12px; margin-bottom: 20px; }
  h1 { font-size: 20px; margin: 0; color: #172B4D; }
  .meta { font-size: 12px; color: #737982; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 20px; }
  .box { background: #F8F9FB; border: 1px solid #E9EBEF; border-radius: 6px; padding: 12px; font-size: 13px; }
  .label { font-size: 11px; color: #737982; margin-bottom: 4px; }
  .sig { border: 1px solid #E9EBEF; border-radius: 6px; padding: 10px; background: #fff; }
</style>
</head>
<body>
  <div class="header">
    <div>
      <h1>FleetX Digital Proof of Delivery</h1>
      <div class="meta">Receipt ID: ${escapeHtml(pod.id)} · ${pod.isSimulated ? "Simulated Demo Record" : "Operator Captured Evidence"}</div>
    </div>
    <div class="meta">${escapeHtml(new Date(pod.timestampIso).toLocaleString("en-IN"))}</div>
  </div>
  <div class="grid">
    <div class="box"><div class="label">Shipment</div><strong>${escapeHtml(pod.shipmentId)}</strong>${shipment ? ` (${escapeHtml(shipment.origin)} to ${escapeHtml(shipment.destination)})` : ""}</div>
    <div class="box"><div class="label">Consignee Receiver</div><strong>${escapeHtml(pod.receiverName)}</strong> · ${escapeHtml(pod.receiverPhone)}</div>
    <div class="box"><div class="label">GPS Coordinates</div>${escapeHtml(pod.coordinates.lat)}, ${escapeHtml(pod.coordinates.lng)} (${escapeHtml(pod.locationName)})</div>
    <div class="box"><div class="label">Remarks</div>${escapeHtml(pod.remarks)}</div>
  </div>
  <div class="sig">
    <div class="label">Customer Signature</div>
    ${safeSig ? `<img src="${safeSig}" alt="Signature" style="max-height:90px;" />` : "<p>Signature unavailable</p>"}
  </div>
</body>
</html>`;
  const blob = new Blob([html], { type: "text/html;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `fleetx-pod-${pod.shipmentId}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function PodCaptureDialog({
  open,
  onOpenChange,
  shipment,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  shipment: Shipment;
}) {
  const capturePod = useFleetStore((s) => s.capturePod);
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const drawingRef = React.useRef(false);
  const hasStrokeRef = React.useRef(false);

  const [receiverName, setReceiverName] = React.useState(
    `${shipment.customerName.split(" ")[0]} Receiving Desk`
  );
  const [receiverPhone, setReceiverPhone] = React.useState(shipment.customerContact);
  const [remarks, setRemarks] = React.useState("Cargo received intact; seal verified.");
  const [photoDataUrl, setPhotoDataUrl] = React.useState<string | null>(null);
  const [photoLabel, setPhotoLabel] = React.useState("Standard Bay Handover");

  const destCity = CITY_MAP[shipment.destination] ?? CITY_MAP["Chennai"];

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    hasStrokeRef.current = false;
  };

  React.useEffect(() => {
    if (open) setTimeout(clearCanvas, 50);
  }, [open]);

  const startDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    ctx.strokeStyle = "#172B4D";
    ctx.lineWidth = 2.2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
    drawingRef.current = true;
    hasStrokeRef.current = true;
  };

  const moveDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext("2d");
    if (!ctx) return;
    const rect = canvasRef.current.getBoundingClientRect();
    ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
    ctx.stroke();
  };

  const endDraw = () => {
    drawingRef.current = false;
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const check = validateUploadFile(file, {
      allowedMimeTypes: ["image/png", "image/jpeg", "image/webp"],
      allowedExtensions: ["png", "jpg", "jpeg", "webp"],
      maxBytes: 5 * 1024 * 1024,
    });
    if (!check.valid) {
      toast.error(check.error ?? "Invalid image file");
      e.target.value = "";
      return;
    }
    setPhotoLabel(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string" && isSafeImageDataUrl(reader.result)) {
        setPhotoDataUrl(reader.result);
      } else {
        toast.error("Invalid image payload rejected");
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    const signatureDataUrl = canvas ? canvas.toDataURL("image/png") : "";
    const validation = validateWithSchema(podSchema, {
      shipmentId: shipment.id,
      receiverName: receiverName.trim(),
      receiverPhone: receiverPhone.trim(),
      signatureDataUrl,
      locationName: `${shipment.destination} Consignee Dock`,
      remarks: remarks.trim() || "Delivered",
    });
    if (!validation.ok) {
      toast.error(validation.error);
      return;
    }
    capturePod({
      shipmentId: shipment.id,
      receiverName: receiverName.trim(),
      receiverPhone: receiverPhone.trim(),
      signatureDataUrl,
      photoDataUrl,
      photoLabel,
      timestampIso: new Date().toISOString(),
      coordinates: { lat: destCity.lat, lng: destCity.lng },
      locationName: `${shipment.destination} Consignee Dock`,
      remarks: remarks.trim() || "Delivered",
      isSimulated: false,
    });
    toast.success(`Proof of Delivery captured for ${shipment.id}`);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Capture Digital Proof of Delivery</DialogTitle>
          <DialogDescription>
            Record consignee signature, delivery photo evidence, GPS stamp, and remarks for {shipment.id}.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="pod-rec">Receiver name</Label>
              <Input id="pod-rec" value={receiverName} onChange={(e) => setReceiverName(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="pod-ph">Receiver phone</Label>
              <Input id="pod-ph" value={receiverPhone} onChange={(e) => setReceiverPhone(e.target.value)} />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <Label>Customer signature</Label>
              <button
                type="button"
                onClick={clearCanvas}
                className="text-[11.5px] font-heading text-[#172B4D] hover:underline cursor-pointer"
              >
                Clear signature
              </button>
            </div>
            <canvas
              ref={canvasRef}
              width={440}
              height={110}
              onPointerDown={startDraw}
              onPointerMove={moveDraw}
              onPointerUp={endDraw}
              onPointerLeave={endDraw}
              className="w-full h-[110px] rounded-md border border-[#E9EBEF] bg-white touch-none cursor-crosshair"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="pod-photo">Delivery photograph (optional upload)</Label>
            <Input id="pod-photo" type="file" accept="image/*" onChange={handlePhotoUpload} className="h-9 pt-1.5 text-[12px]" />
            {photoDataUrl && (
              <img src={photoDataUrl} alt="Delivery evidence" className="mt-1 h-24 w-auto rounded border border-[#E9EBEF] object-cover" />
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="pod-rem">Delivery remarks</Label>
            <Textarea id="pod-rem" value={remarks} onChange={(e) => setRemarks(e.target.value)} />
          </div>

          <div className="rounded-md bg-[#F8F9FB] px-3 py-2 text-[11.5px] text-[#737982] tabular-nums">
            Stamp: {shipment.destination} ({destCity.lat}, {destCity.lng}) · {new Date().toLocaleString("en-IN")}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit">Confirm delivery &amp; save POD</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
