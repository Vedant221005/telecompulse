export type Carrier = "Jio_Business" | "Airtel_Corporate" | "Vi_Enterprise";
export type DeviceStatus = "Active" | "In_Repair" | "Unassigned" | "Terminated";
export type AuditStatus = "Normal" | "Overage_Alert" | "Ghost_Line_Alert";
export type TicketType =
  | "Plan_Upgrade"
  | "International_Roaming"
  | "Device_Repair"
  | "Billing_Dispute";
export type TicketStatus = "Open" | "Approved" | "Resolved";

export interface Device {
  id: string;
  imei: string;
  deviceModel: string;
  employeeName: string | null;
  employeeEmail: string | null;
  department: string;
  carrier: Carrier;
  phoneNumber: string;
  monthlyPlanLimitINR: number;
  monthlyDataCapGB: number;
  status: DeviceStatus;
  createdAt: string;
  updatedAt: string;
}

export interface DeviceListResponse {
  devices: Device[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
  kpis: {
    totalDevices: number;
    activeDevices: number;
    unassignedDevices: number;
    totalMonthlySpendINR: number;
    flaggedAnomaliesCount: number;
    potentialSavingsINR: number;
  };
}

export interface Invoice {
  id: string;
  billingMonth: string;
  deviceId: string;
  phoneNumber: string;
  carrier: Carrier;
  billedAmountINR: number;
  dataUsedGB: number;
  roamingChargesINR: number;
  auditStatus: AuditStatus;
  auditNotes: string;
  potentialSavingsINR: number;
  createdAt: string;
  updatedAt: string;
}

export interface InvoiceWithDevice extends Invoice {
  device: Device;
}

export interface Ticket {
  id: string;
  ticketCode: string;
  deviceId: string;
  employeeName: string;
  type: TicketType;
  description: string;
  status: TicketStatus;
  createdAt: string;
  updatedAt: string;
}

export interface TicketWithDevice extends Ticket {
  device: Device;
}

export interface AuditSummary {
  totalInvoices: number;
  normalCount: number;
  overageCount: number;
  ghostLineCount: number;
  potentialSavingsINR: number;
}

export interface SeedResponse {
  message: string;
  counts: {
    devices: number;
    invoices: number;
    tickets: number;
  };
}

export interface DeviceCreateInput {
  imei: string;
  deviceModel: string;
  employeeName: string | null;
  employeeEmail: string | null;
  department: string;
  carrier: Carrier;
  phoneNumber: string;
  monthlyPlanLimitINR: number;
  monthlyDataCapGB: number;
  status: DeviceStatus;
}

export interface DeviceUpdateInput {
  status?: DeviceStatus;
  employeeName?: string | null;
  employeeEmail?: string | null;
}
