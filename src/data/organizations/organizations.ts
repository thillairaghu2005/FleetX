import { z } from "zod";
import type { Organization } from "@/types/fleet";
import { DEMO_NOW_ISO } from "@/data/geo";

export const PRIMARY_ORGANIZATION_ID = "ORG-DEMO";

export const organizationInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Organization name must be at least 2 characters")
    .max(120),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Slug must contain lowercase letters, numbers, and hyphens only"
    )
    .min(2)
    .max(80),
  description: z.string().trim().min(4, "Description is required").max(400),
  industry: z.string().trim().min(2, "Industry is required").max(80),
  email: z.string().trim().email("Enter a valid organization email"),
  phone: z.string().trim().min(8, "Enter a valid phone number").max(28),
  website: z
    .string()
    .trim()
    .refine(
      (val) => !val || /^https?:\/\/[^\s]+$/i.test(val),
      "Website must start with http:// or https://"
    ),
  address: z.string().trim().min(3, "Street address is required").max(200),
  city: z.string().trim().min(2, "City is required").max(80),
  state: z.string().trim().min(2, "State is required").max(80),
  country: z.string().trim().min(2, "Country is required").max(80),
});

export type OrganizationInput = z.infer<typeof organizationInputSchema>;

export function slugifyOrganizationName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

export function createInitialOrganizations(): Organization[] {
  return [
    {
      id: PRIMARY_ORGANIZATION_ID,
      name: "FleetX Demo Logistics",
      slug: "fleetx-demo-logistics",
      description:
        "Primary enterprise demonstration organization covering South & West India line-haul, cold chain, and last-mile corridors.",
      industry: "Logistics Provider",
      email: "ops@fleetx.in",
      phone: "+91 44 4290 1840",
      website: "https://fleetx.example.in",
      address: "Guindy Industrial Estate, Phase II",
      city: "Chennai",
      state: "Tamil Nadu",
      country: "India",
      logo: "/branding/fleetx-mark.svg",
      status: "Active",
      createdAt: "2025-04-12T09:00:00.000Z",
      updatedAt: DEMO_NOW_ISO,
      driverCountHint: 75,
    },
    {
      id: "ORG-CHN-EXP",
      name: "Chennai Express Logistics",
      slug: "chennai-express-logistics",
      description:
        "Regional express freight and port-to-hub drayage operator serving Tamil Nadu & Puducherry industrial clusters.",
      industry: "Transportation",
      email: "dispatch@chennaiexpress.example.in",
      phone: "+91 44 2814 5590",
      website: "https://chennaiexpress.example.in",
      address: "Sriperumbudur Logistics Park, SIPCOT",
      city: "Chennai",
      state: "Tamil Nadu",
      country: "India",
      logo: "/branding/fleetx-mark.svg",
      status: "Active",
      createdAt: "2025-09-18T10:30:00.000Z",
      updatedAt: DEMO_NOW_ISO,
      driverCountHint: 18,
    },
    {
      id: "ORG-SOUTH-CRG",
      name: "Southern Cargo Solutions",
      slug: "southern-cargo-solutions",
      description:
        "Interstate contract cargo, pharmaceuticals cold-chain, and e-commerce trunk carrier headquartered in Bengaluru.",
      industry: "Cargo and Freight",
      email: "control@southerncargo.example.in",
      phone: "+91 80 4120 7730",
      website: "https://southerncargo.example.in",
      address: "Peenya Industrial Area, Stage III",
      city: "Bengaluru",
      state: "Karnataka",
      country: "India",
      logo: "/branding/fleetx-mark.svg",
      status: "Active",
      createdAt: "2026-01-22T08:15:00.000Z",
      updatedAt: DEMO_NOW_ISO,
      driverCountHint: 30,
    },
  ];
}
