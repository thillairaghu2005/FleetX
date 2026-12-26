import type { Driver, FuelTransaction, FuelType, Vehicle } from "@/types/fleet";
import { createRng, daysAgoIso } from "./geo";

const STATIONS = [
  "IndianOil Highway Hub — Sriperumbudur",
  "BPCL Fleet Station — Hosur",
  "HPCL Express Depot — Nelamangala",
  "IOCL Corridor Pump — Shamshabad",
  "Shell Mobility — Coimbatore Bypass",
  "Reliance Jio-bp — Pune Expressway",
  "BPCL Fuel Park — Vijayawada",
  "ChargeZone EV Hub — Whitefield",
  "Tata Power EZ Charge — Guindy",
  "HPCL CNG Station — Vellore",
];

const PRICE_RANGE: Record<FuelType, [number, number]> = {
  Diesel: [92.4, 96.2],
  Petrol: [101.2, 105.8],
  CNG: [83.5, 88.2],
  Electric: [12.5, 16.0],
};

export function generateFuelTransactions(
  vehicles: Vehicle[],
  drivers: Driver[]
): FuelTransaction[] {
  const rng = createRng(6113);
  const driverMap = new Map(drivers.map((d) => [d.id, d]));

  return Array.from({ length: 240 }, (_, i) => {
    const id = `FUL-${String(1001 + i)}`;
    const vehicle = vehicles[i % vehicles.length];
    const driver = vehicle.assignedDriverId
      ? driverMap.get(vehicle.assignedDriverId) ?? null
      : drivers[i % drivers.length];

    const [minP, maxP] = PRICE_RANGE[vehicle.fuelType];
    const pricePerLitreInr = Number((minP + rng() * (maxP - minP)).toFixed(2));
    const quantityLitres =
      vehicle.type === "Heavy"
        ? Math.round(140 + rng() * 180)
        : vehicle.type === "Truck"
        ? Math.round(75 + rng() * 110)
        : vehicle.fuelType === "Electric"
        ? Math.round(28 + rng() * 44)
        : Math.round(22 + rng() * 42);

    const totalCostInr = Math.round(quantityLitres * pricePerLitreInr);
    const station =
      vehicle.fuelType === "Electric"
        ? STATIONS[7 + (i % 2)]
        : vehicle.fuelType === "CNG"
        ? STATIONS[9]
        : STATIONS[i % 7];

    // Spread realistically across 180 days (6 months)
    const daysAgo = Math.floor((i / 240) * 175 + rng() * 5);

    return {
      id,
      vehicleId: vehicle.id,
      registrationNumber: vehicle.registrationNumber,
      driverId: driver?.id ?? null,
      driverName: driver?.name ?? "Unassigned",
      fuelType: vehicle.fuelType,
      station,
      quantityLitres,
      pricePerLitreInr,
      totalCostInr,
      odometerKm: Math.max(4000, vehicle.mileageKm - Math.round(daysAgo * 120)),
      transactionDate: daysAgoIso(daysAgo, -Math.floor(rng() * 10)),
    };
  }).sort(
    (a, b) =>
      Date.parse(b.transactionDate) - Date.parse(a.transactionDate)
  );
}
