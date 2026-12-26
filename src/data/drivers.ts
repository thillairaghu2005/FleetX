import type { Driver, DriverStatus, DriverType } from "@/types/fleet";
import { createRng, daysAgoIso } from "./geo";

const FIRST_NAMES = [
  "Karthik", "Aravind", "Suresh", "Rajesh", "Prakash", "Vikram", "Deepak",
  "Senthil", "Manoj", "Naveen", "Ramesh", "Ganesh", "Ashok", "Mahesh",
  "Pradeep", "Santosh", "Dinesh", "Harish", "Kiran", "Lokesh", "Mohan",
  "Nikhil", "Pavan", "Ravi", "Sanjay", "Venkat", "Yogesh", "Anil",
  "Balaji", "Chetan", "Girish", "Hemant", "Imran", "Jagan", "Kamal",
  "Lakshman", "Murugan", "Nagaraj", "Omkar", "Raghav", "Salman", "Tamil",
  "Uday", "Vasanth", "Vinoth", "Aakash", "Bharath", "Chandra", "Devendra",
  "Farhan",
];

const LAST_NAMES = [
  "Subramanian", "Krishnan", "Reddy", "Nair", "Gowda", "Patel", "Sharma",
  "Iyer", "Rao", "Pillai", "Kulkarni", "Joshi", "Verma", "Menon", "Naidu",
  "Shetty", "Deshmukh", "Thakur", "Choudhary", "Babu", "Selvam", "Kumar",
  "Murthy", "Srinivasan", "Narayanan", "Natarajan", "Rajan", "Sundaram",
  "Patil", "Bhat",
];

const BASE_CITIES = [
  "Chennai", "Bengaluru", "Hyderabad", "Coimbatore", "Hosur",
  "Madurai", "Vijayawada", "Pune", "Mumbai", "Kochi",
];

const STATE_PREFIX = ["TN", "KA", "TS", "TN", "TN", "TN", "AP", "MH", "MH", "KL"];

export function generateDrivers(): Driver[] {
  const rng = createRng(2007);
  const driverTypes: DriverType[] = ["Long Haul", "Regional", "Last Mile", "Dedicated"];
  const usedNames = new Set<string>();

  return Array.from({ length: 75 }, (_, i) => {
    const id = `DRV-${String(i + 1).padStart(3, "0")}`;
    let fullName = "";
    let attempt = 0;
    do {
      const f = FIRST_NAMES[(i * 7 + attempt + Math.floor(rng() * FIRST_NAMES.length)) % FIRST_NAMES.length];
      const l = LAST_NAMES[(i * 11 + attempt + Math.floor(rng() * LAST_NAMES.length)) % LAST_NAMES.length];
      fullName = `${f} ${l}`;
      attempt++;
    } while (usedNames.has(fullName) && attempt < 200);
    usedNames.add(fullName);

    const parts = fullName.split(" ");
    const initials = `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    const cityIdx = i % BASE_CITIES.length;
    const baseCity = BASE_CITIES[cityIdx];
    const st = STATE_PREFIX[cityIdx];

    const experienceYears = 2 + Math.floor(rng() * 14);
    const totalTrips = 65 + Math.floor(rng() * 340);
    const failedDeliveries = Math.floor(rng() * Math.max(2, totalTrips * 0.04));
    const completedDeliveries = totalTrips - failedDeliveries;
    const rating = Number((4.1 + rng() * 0.85).toFixed(2));

    let status: DriverStatus = "Available";
    if (i < 46) status = "In Transit";
    else if (i < 58) status = "On Duty";
    else if (i < 66) status = "Available";
    else if (i < 71) status = "Off Duty";
    else status = "On Leave";

    const phoneMid = String(60000 + Math.floor(rng() * 39999));
    const phoneEnd = String(10000 + Math.floor(rng() * 89999));
    const licenseYear = 2012 + Math.floor(rng() * 10);
    const licenseNum = `${st}${String(1 + (i % 65)).padStart(2, "0")}${licenseYear}${String(1042100 + i * 3719).slice(0, 7)}`;
    const expiryYear = 2027 + Math.floor(rng() * 5);
    const expiryMonth = String(1 + (i % 12)).padStart(2, "0");

    return {
      id,
      name: fullName,
      initials,
      phone: `+91 ${phoneMid.slice(0, 5)} ${phoneEnd.slice(0, 5)}`,
      email: `${parts[0].toLowerCase()}.${parts[1].toLowerCase()}@fleetx.in`,
      licenseNumber: licenseNum,
      licenseExpiryDate: `${expiryYear}-${expiryMonth}-15`,
      driverType: driverTypes[i % driverTypes.length],
      assignedVehicleId: null,
      baseCity,
      experienceYears,
      totalTrips,
      completedDeliveries,
      failedDeliveries,
      rating,
      status,
      joinedDate: daysAgoIso(180 + Math.floor(rng() * 1600)),
    };
  });
}
