# FleetX — PostgreSQL Database Architecture

> **Status:** Documented target schema for production backend migration. FleetX currently runs in Demo Mode with in-memory Zustand state (`localStorage` for user preferences & driver offline queue) and does **not** connect directly to a PostgreSQL instance.

---

## Core Relational Schema (PostgreSQL 16+)

```sql
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(32) UNIQUE NOT NULL,
  name VARCHAR(120) NOT NULL,
  contact_email VARCHAR(160) NOT NULL,
  support_phone VARCHAR(32),
  headquarters TEXT,
  timezone VARCHAR(64) NOT NULL DEFAULT 'Asia/Kolkata',
  currency VARCHAR(8) NOT NULL DEFAULT 'INR',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(64) UNIQUE NOT NULL
);

CREATE TABLE permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(64) UNIQUE NOT NULL
);

CREATE TABLE role_permissions (
  role_id UUID REFERENCES roles(id) ON DELETE CASCADE,
  permission_id UUID REFERENCES permissions(id) ON DELETE CASCADE,
  PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id),
  role_id UUID NOT NULL REFERENCES roles(id),
  name VARCHAR(120) NOT NULL,
  email VARCHAR(160) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE TABLE routes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id),
  code VARCHAR(32) NOT NULL,
  name VARCHAR(140) NOT NULL,
  origin VARCHAR(80) NOT NULL,
  destination VARCHAR(80) NOT NULL,
  total_distance_km INTEGER NOT NULL CHECK (total_distance_km > 0),
  estimated_duration_min INTEGER NOT NULL CHECK (estimated_duration_min > 0),
  waypoints_json JSONB NOT NULL DEFAULT '[]',
  status VARCHAR(24) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (organization_id, code)
);

CREATE TABLE drivers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id),
  driver_code VARCHAR(24) NOT NULL,
  name VARCHAR(120) NOT NULL,
  phone VARCHAR(32) NOT NULL,
  email VARCHAR(160) NOT NULL,
  license_number VARCHAR(32) NOT NULL,
  license_expiry_date DATE NOT NULL,
  driver_type VARCHAR(32) NOT NULL,
  base_city VARCHAR(80) NOT NULL,
  status VARCHAR(24) NOT NULL,
  rating NUMERIC(3,2) NOT NULL DEFAULT 4.50,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ,
  UNIQUE (organization_id, driver_code)
);

CREATE TABLE vehicles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id),
  vehicle_code VARCHAR(24) NOT NULL,
  registration_number VARCHAR(24) NOT NULL,
  vehicle_type VARCHAR(32) NOT NULL,
  manufacturer VARCHAR(64) NOT NULL,
  model VARCHAR(64) NOT NULL,
  model_year SMALLINT NOT NULL,
  fuel_type VARCHAR(24) NOT NULL,
  capacity_kg INTEGER NOT NULL CHECK (capacity_kg > 0),
  assigned_driver_id UUID REFERENCES drivers(id),
  current_route_id UUID REFERENCES routes(id),
  status VARCHAR(24) NOT NULL,
  fuel_level_pct NUMERIC(5,2) NOT NULL CHECK (fuel_level_pct BETWEEN 0 AND 100),
  mileage_km INTEGER NOT NULL CHECK (mileage_km >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ,
  UNIQUE (organization_id, registration_number)
);

CREATE TABLE shipments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id),
  shipment_code VARCHAR(24) NOT NULL,
  tracking_number VARCHAR(32) UNIQUE NOT NULL,
  route_id UUID NOT NULL REFERENCES routes(id),
  assigned_vehicle_id UUID REFERENCES vehicles(id),
  assigned_driver_id UUID REFERENCES drivers(id),
  customer_name VARCHAR(140) NOT NULL,
  customer_contact VARCHAR(32) NOT NULL,
  weight_kg INTEGER NOT NULL CHECK (weight_kg > 0),
  value_inr NUMERIC(14,2) NOT NULL CHECK (value_inr > 0),
  status VARCHAR(32) NOT NULL,
  expected_delivery_at TIMESTAMPTZ NOT NULL,
  actual_delivery_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE TABLE dispatches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id),
  shipment_id UUID NOT NULL REFERENCES shipments(id),
  vehicle_id UUID NOT NULL REFERENCES vehicles(id),
  driver_id UUID NOT NULL REFERENCES drivers(id),
  status VARCHAR(32) NOT NULL,
  approved_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE fuel_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id),
  vehicle_id UUID NOT NULL REFERENCES vehicles(id),
  driver_id UUID REFERENCES drivers(id),
  quantity_litres NUMERIC(10,2) NOT NULL CHECK (quantity_litres > 0),
  price_per_litre_inr NUMERIC(10,2) NOT NULL CHECK (price_per_litre_inr > 0),
  total_cost_inr NUMERIC(12,2) NOT NULL CHECK (total_cost_inr > 0),
  odometer_km INTEGER NOT NULL CHECK (odometer_km >= 0),
  transaction_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE maintenance_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id),
  vehicle_id UUID NOT NULL REFERENCES vehicles(id),
  maintenance_type VARCHAR(64) NOT NULL,
  priority VARCHAR(16) NOT NULL,
  cost_inr NUMERIC(12,2) NOT NULL CHECK (cost_inr >= 0),
  status VARCHAR(24) NOT NULL,
  scheduled_at TIMESTAMPTZ NOT NULL,
  completed_at TIMESTAMPTZ
);

CREATE TABLE proofs_of_delivery (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id),
  shipment_id UUID UNIQUE NOT NULL REFERENCES shipments(id),
  receiver_name VARCHAR(120) NOT NULL,
  receiver_phone VARCHAR(32) NOT NULL,
  signature_url TEXT NOT NULL,
  photo_url TEXT,
  lat NUMERIC(9,6) NOT NULL,
  lng NUMERIC(9,6) NOT NULL,
  captured_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE incidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id),
  vehicle_id UUID REFERENCES vehicles(id),
  driver_id UUID REFERENCES drivers(id),
  shipment_id UUID REFERENCES shipments(id),
  category VARCHAR(48) NOT NULL,
  severity VARCHAR(16) NOT NULL,
  status VARCHAR(24) NOT NULL,
  title VARCHAR(160) NOT NULL,
  description TEXT NOT NULL,
  reported_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE compliance_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id),
  entity_type VARCHAR(16) NOT NULL,
  entity_id UUID NOT NULL,
  doc_type VARCHAR(64) NOT NULL,
  document_number VARCHAR(64) NOT NULL,
  expiry_date DATE NOT NULL,
  verification_status VARCHAR(24) NOT NULL
);

CREATE TABLE warehouses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id),
  code VARCHAR(32) NOT NULL,
  name VARCHAR(140) NOT NULL,
  city VARCHAR(80) NOT NULL,
  capacity_units INTEGER NOT NULL CHECK (capacity_units > 0),
  occupied_units INTEGER NOT NULL CHECK (occupied_units >= 0)
);

CREATE TABLE vendors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id),
  name VARCHAR(140) NOT NULL,
  category VARCHAR(48) NOT NULL,
  gstin VARCHAR(15) NOT NULL,
  sla_score NUMERIC(5,2) NOT NULL
);

CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id),
  category VARCHAR(32) NOT NULL,
  severity VARCHAR(16) NOT NULL,
  title VARCHAR(160) NOT NULL,
  acknowledged BOOLEAN NOT NULL DEFAULT FALSE,
  resolved BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id),
  actor_user_id UUID REFERENCES users(id),
  module VARCHAR(64) NOT NULL,
  action VARCHAR(200) NOT NULL,
  target_ref VARCHAR(80),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_vehicles_org_status ON vehicles(organization_id, status) WHERE deleted_at IS NULL;
CREATE INDEX idx_shipments_org_status ON shipments(organization_id, status) WHERE deleted_at IS NULL;
CREATE INDEX idx_fuel_vehicle_time ON fuel_transactions(vehicle_id, transaction_at DESC);
CREATE INDEX idx_audit_org_time ON audit_logs(organization_id, created_at DESC);
```
