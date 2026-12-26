# FleetX — API Integration Guide & Contracts

## Provider Separation

FleetX cleanly separates demo state from production REST API calls via `src/services/api/data-provider.ts`:

- **Demo Mode (`NEXT_PUBLIC_DATA_MODE=demo`)**: Uses `demoDataProvider` backed by the deterministic `useFleetStore` Zustand dataset.
- **API Mode (`NEXT_PUBLIC_DATA_MODE=api`)**: Uses `apiDataProvider` routed through `FleetApiClient` (`src/services/api/api-client.ts`) with typed requests, timeouts (`10s`), `AbortController`, safe `GET` exponential backoff retries, correlation IDs (`X-Correlation-ID`), Bearer token injection hook, and Zod runtime response parsing.
- **Fail-Safe Guard:** If `NEXT_PUBLIC_DATA_MODE=api` is set without `NEXT_PUBLIC_API_BASE_URL`, `getClientEnv()` safely falls back to Demo Mode so the frontend never issues broken relative calls.

---

## REST API Contracts (OpenAPI-Aligned Summary)

All endpoints require `Authorization: Bearer <JWT>` in production and enforce tenant scoping (`organizationId`) and server-side RBAC permissions from `src/lib/auth/permissions.ts`.

### Vehicles (`/api/v1/vehicles`)
- `GET /api/v1/vehicles?page=1&pageSize=25&status=&type=&search=` -> `PaginatedResponse<Vehicle>`
  - Permission: authenticated user within org
- `GET /api/v1/vehicles/:id` -> `Vehicle` (`404 NOT_FOUND` if missing)
- `POST /api/v1/vehicles` -> `201 Created` (`vehicleSchema` validated)
  - Permission: `vehicles:create`
- `PATCH /api/v1/vehicles/:id` -> `200 OK`
  - Permission: `vehicles:edit`
- `DELETE /api/v1/vehicles/:id` -> `204 No Content`
  - Permission: `vehicles:delete`

### Drivers (`/api/v1/drivers`)
- `GET /api/v1/drivers?page=1&pageSize=25` -> `PaginatedResponse<Driver>`
- `POST /api/v1/drivers` / `PATCH /api/v1/drivers/:id` -> `driverSchema` validated

### Shipments (`/api/v1/shipments`)
- `GET /api/v1/shipments?page=1&pageSize=25&status=&routeId=` -> `PaginatedResponse<Shipment>`
- `POST /api/v1/shipments` -> `201 Created` (`shipmentSchema` validated, `shipments:create`)
- `PATCH /api/v1/shipments/:id` -> enforces `SHIPMENT_TRANSITIONS` (`shipments:cancel` required for `Cancelled`)

### Dispatches (`/api/v1/dispatches`)
- `POST /api/v1/dispatches` -> `dispatchSchema` (`dispatch:assign`)
- `POST /api/v1/dispatches/:id/decision` -> `{ approved: boolean }` (`dispatch:approve`)

### Proof of Delivery (`/api/v1/pods`)
- `POST /api/v1/pods` -> `podSchema` + pre-signed S3/GCS image URL or validated base64 signature (`driver_pwa:operate`)

### Maintenance, Fuel, Incidents, Compliance, Financials
- `GET/POST/PATCH /api/v1/maintenance` (`maintenanceSchema`, `maintenance:schedule`, `maintenance:approve`)
- `GET/POST /api/v1/fuel` (`fuelTransactionSchema`)
- `GET/POST/PATCH /api/v1/incidents` (`incidentSchema`)
- `GET/POST /api/v1/compliance/:id/verify` (`compliance:verify`)
- `GET /api/v1/financials/summary` (`financials:read`)

### Standard Error Envelope

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "registrationNumber: Use format XX-00-XX-0000",
    "correlationId": "c82b6f01-..."
  }
}
```
