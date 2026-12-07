# TelecomPulse — Enterprise Mobility & Expense Management (IMS Platform)

**A portfolio-ready enterprise mobility prototype that models the mobile-device lifecycle, automates carrier invoice audits, and gives employees a self-service path for mobility requests—drawing inspiration from Sakon's IMS platform.**

[Live Demo (Vercel)](https://your-telecompulse-demo.vercel.app) · [Postman Collection](./postman/TelecomPulse.postman_collection.json)

> TelecomPulse is an independent demo project and is not affiliated with or endorsed by Sakon.

## Application Screenshots

### Admin device inventory

![TelecomPulse admin device inventory](./public/screenshots/admin-inventory.png)

Search, filter, assign, and manage enterprise devices and wireless lines.

### Carrier invoice auditor

![TelecomPulse carrier invoice auditor](./public/screenshots/invoice-auditor.png)

Review carrier charges, plan limits, data usage, audit findings, and potential savings.

### Service request queue

![TelecomPulse service request queue](./public/screenshots/service-requests.png)

Approve or resolve employee mobility requests from one operational queue.

### Employee self-service portal

![TelecomPulse employee self-service portal](./public/screenshots/employee-portal.png)

Employees can review their assigned line, data usage, latest bill, and submitted requests.

## Tech Stack

- **Next.js App Router** — route-based application UI and REST API handlers.
- **TypeScript** — typed API payloads, UI state, and component contracts.
- **Tailwind CSS** — responsive dashboard and component styling.
- **Prisma ORM** — PostgreSQL schema, generated client, pagination, aggregation, and transactions.
- **NeonDB (Serverless PostgreSQL)** — pooled application connection and direct database connection.
- **Postman** — importable collection for the primary API workflows.
- **Vercel** — deployment target for the Next.js application.
- **lucide-react** — consistent interface iconography.

## Relational Architecture

The Prisma schema in [`prisma/schema.prisma`](./prisma/schema.prisma) models a device-centered mobility inventory:

```text
Device 1 ──────── * Invoice
       └───────── * Ticket
```

- A **Device** has a unique IMEI and phone number, carrier, department, optional employee assignment, plan limits, and lifecycle status.
- An **Invoice** belongs to one device and records a billing month, billed amount, data use, roaming charges, audit result, notes, and potential savings.
- A **Ticket** belongs to one device and records an employee request, request type, description, workflow status, and unique `TKT-XXXX` code.
- Both child relations use `onDelete: Cascade`; deleting a device removes its invoices and tickets.
- PostgreSQL enums constrain `Carrier`, `DeviceStatus`, `AuditStatus`, `TicketType`, and `TicketStatus`.

The schema uses `DATABASE_URL` for the Neon pooled connection and `DIRECT_URL` for direct database access. Invoice and ticket API responses include their related device records.

## Core Features

### Admin Console

- **Operations KPIs:** total managed devices, active and unassigned counts, monthly plan-limit spend, flagged invoices, and potential savings. Currency values use the Indian `en-IN` locale.
- **Device inventory:** paginated search by employee name, IMEI, or phone number; status and carrier filters; device onboarding; employee assignment; and lifecycle updates.
- **Lifecycle management:** create devices through `POST /api/devices` and update assignment or status through `PATCH /api/devices/[id]`.
- **Carrier invoice auditor:** compare billed amounts and data usage against each device’s limits. Run `POST /api/invoices/audit` to flag ghost lines and overages, write audit notes, and calculate potential savings.
- **Service request queue:** review requests and move tickets through `Open`, `Approved`, and `Resolved` using `PATCH /api/tickets/[id]`.
- KPI and list data refresh after dashboard actions, with manual refresh available.

### Employee Self-Service Portal

The role switcher opens an employee-facing view with a selector for active, assigned employee lines. Employees can review their device model, IMEI, phone number, carrier, lifecycle status, monthly data used versus cap, and latest invoice audit status. The request form submits plan-upgrade, international-roaming, device-repair, and billing-dispute tickets through `POST /api/tickets`; submitted tickets and their current statuses appear in the portal.

> The role switcher is a demo UI control, not an authentication or authorization boundary.

## REST API Reference

All endpoints return JSON. Failure responses use `{ "error": "..." }`. Date fields in Prisma records are serialized as ISO strings.

| Method | Endpoint | Query parameters / request body | Success response | HTTP statuses |
| --- | --- | --- | --- | --- |
| `POST` | `/api/seed` | No body. Replaces current tickets, invoices, and devices in a transaction. | `{ "message": "Database seeded", "counts": { "devices": 25, "invoices": 25, "tickets": 4 } }` | `200`, `404` in production, `500` |
| `GET` | `/api/devices` | Query: `page` (default `1`), `limit` (default `10`, maximum `100`), `search`, `status`, `carrier`. Status values: `Active`, `In_Repair`, `Unassigned`, `Terminated`. Carrier values: `Jio_Business`, `Airtel_Corporate`, `Vi_Enterprise`. | `{ "devices": [...], "pagination": { "total", "page", "limit", "totalPages" }, "kpis": { "totalDevices", "activeDevices", "unassignedDevices", "totalMonthlySpendINR", "flaggedAnomaliesCount", "potentialSavingsINR" } }` | `200`, `400` for invalid query values, `500` |
| `POST` | `/api/devices` | JSON: required `imei`, `deviceModel`, `department`, `carrier`, `phoneNumber`, `monthlyPlanLimitINR`, `monthlyDataCapGB`; optional `employeeName`, `employeeEmail` (string or `null`), and `status`. | Created device record. | `201`, `400` for invalid input or duplicate IMEI/phone, `500` |
| `PATCH` | `/api/devices/[id]` | Path: device `id`. JSON: one or more of `status`, `employeeName`, `employeeEmail`. Assignment fields may be strings or `null`. | Updated device record. | `200`, `400` for invalid/empty update, `404`, `500` |
| `GET` | `/api/invoices` | No query parameters. | `{ "invoices": [...] }`; each invoice includes `device`, with audit anomalies first. | `200`, `500` |
| `POST` | `/api/invoices/audit` | No body. Evaluates every invoice against its related device. | `{ "summary": { "totalInvoices", "normalCount", "overageCount", "ghostLineCount", "potentialSavingsINR" } }` | `200`, `500` |
| `GET` | `/api/tickets` | No query parameters. | `{ "tickets": [...] }`; each ticket includes `device`. | `200`, `500` |
| `POST` | `/api/tickets` | JSON: required `deviceId`, `type`, `description`; optional non-empty `employeeName`. Types: `Plan_Upgrade`, `International_Roaming`, `Device_Repair`, `Billing_Dispute`. | Created ticket with generated `ticketCode` and related `device`. | `201`, `400` for invalid input, `404` if the device does not exist, `500` |
| `PATCH` | `/api/tickets/[id]` | Path: ticket `id`. JSON: required `status` (`Open`, `Approved`, or `Resolved`). | Updated ticket with related `device`. | `200`, `400` for invalid status, `404`, `500` |

`GET /api/devices` searches `employeeName`, `imei`, and `phoneNumber` case-insensitively. The KPI values are calculated across the full inventory, independently of the current list filters. The audit classifies devices in `Unassigned` or `Terminated` status as ghost lines; otherwise, billed-amount or data-cap breaches are overages.

## Reviewer Walkthrough (Under 3 Minutes)

### Step 1 — Seed baseline demo data

For a local review, open the app and click **Seed Demo Data**. It replaces the existing demo records with **25 corporate devices, 25 November 2026 invoices, and 4 sample service tickets**. The seed endpoint intentionally returns `404` in production. For a live Vercel review, use an environment that has already been seeded rather than attempting to reseed production.

### Step 2 — Test device inventory, pagination, and validation

In **Admin Console → Device inventory**, move between pages (10 devices per page), search by employee/IMEI/phone, and filter by lifecycle status or carrier. Use **Manage** to change an assignment or lifecycle status. Select **Add device** to onboard a line; trying an existing IMEI or phone number should show the API’s duplicate validation error.

### Step 3 — Run the automated carrier invoice audit

Open **Invoice auditor** and click **Run automated carrier audit**. Before the audit, invoices start with `Normal` status and zero potential savings. Afterward, the demo data should show **5 Ghost Line Alerts**, **4 Overage Alerts**, and **16 Normal invoices**. Ghost-line savings use the billed amount; overage savings use the excess over the plan limit. The summary and the **Identified cost savings (₹)** KPI update from the audit results.

### Step 4 — Test employee self-service and ticket approval

Switch to **Employee Self-Service**, choose an active employee, and submit a mobility request. Return to **Admin Console → Service requests** to find it in the queue. Click **Approve** and then **Resolve**; the updated status is reflected in the employee ticket history.

### Step 5 — Test the API with Postman

Import [`postman/TelecomPulse.postman_collection.json`](./postman/TelecomPulse.postman_collection.json) into Postman. `baseUrl` defaults to `http://localhost:3000`. Run **Get Paginated Devices**, copy a returned device `id` into the collection’s `deviceId` variable, then try **Update Device Lifecycle** or **Create Employee Ticket**. The collection also includes **Seed Demo Data** and **Run Carrier Audit**.

## Local Setup

1. Clone the repository and enter its folder:

   ```bash
   git clone <repository-url>
   cd telecompulse
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

   The package `postinstall` script generates Prisma Client.

3. Create a local `.env` file based on `.env.example` and fill in the values from your Neon project:

   ```dotenv
   DATABASE_URL="postgresql://<user>:<password>@<neon-pooled-host>/<database>?sslmode=require"
   DIRECT_URL="postgresql://<user>:<password>@<neon-direct-host>/<database>?sslmode=require"
   ```

   Use the Neon pooled hostname for `DATABASE_URL` and the direct (non-pooler) hostname for `DIRECT_URL`. Keep credentials private; do not commit `.env`.

4. Generate the client and synchronize the schema:

   ```bash
   npx prisma generate
   npx prisma db push
   ```

5. Start the development server and open [http://localhost:3000](http://localhost:3000):

   ```bash
   npm run dev
   ```

## Vercel Deployment

1. Import the repository into Vercel and configure `DATABASE_URL` and `DIRECT_URL` in the project’s Environment Variables for the intended Preview and Production environments.
2. Assign `DATABASE_URL` to Neon’s pooled connection and `DIRECT_URL` to the direct connection. Do not put database credentials in client-side variables or source control.
3. Run `npx prisma generate` and apply schema updates with `npx prisma db push` against the intended Neon database before relying on the deployment. Confirm the selected Neon branch and environment before changing its schema.
4. Deploy using the standard Next.js build. The `postinstall` script generates Prisma Client during dependency installation.
5. `/api/seed` is disabled when `NODE_ENV=production`; load production demo data through a controlled non-production process instead.
6. This prototype does not implement authentication or tenant authorization. Add and enforce access controls for API routes and data before using it with real employees or production records.
