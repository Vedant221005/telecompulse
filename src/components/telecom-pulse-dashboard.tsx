"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  CircleDollarSign,
  ClipboardList,
  Database,
  FileSearch,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  X,
} from "lucide-react";
import { apiRequest, jsonRequest } from "./api-client";
import { DeviceInventory } from "./device-inventory";
import { EmployeeSelfService } from "./employee-self-service";
import { InvoiceAuditor } from "./invoice-auditor";
import { TicketQueue } from "./ticket-queue";
import {
  Button,
  formatINR,
} from "./ui";
import type {
  AuditSummary,
  Device,
  DeviceCreateInput,
  DeviceListResponse,
  DeviceUpdateInput,
  InvoiceWithDevice,
  SeedResponse,
  TicketStatus,
  TicketWithDevice,
  TicketType,
} from "./types";

type Role = "admin" | "employee";
type AdminSection = "devices" | "invoices" | "tickets";
type Notice = { message: string; tone: "success" | "error" };

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

export function TelecomPulseDashboard() {
  const [role, setRole] = useState<Role>("admin");
  const [adminSection, setAdminSection] = useState<AdminSection>("devices");
  const [deviceResult, setDeviceResult] = useState<DeviceListResponse | null>(null);
  const [activeDevices, setActiveDevices] = useState<Device[]>([]);
  const [invoices, setInvoices] = useState<InvoiceWithDevice[]>([]);
  const [tickets, setTickets] = useState<TicketWithDevice[]>([]);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [carrierFilter, setCarrierFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const requestSequence = useRef(0);

  const notify = useCallback((message: string, tone: Notice["tone"] = "success") => {
    setNotice({ message, tone });
  }, []);

  const refreshData = useCallback(async () => {
    const sequence = ++requestSequence.current;
    setLoading(true);
    const query = new URLSearchParams({
      page: String(page),
      limit: "10",
    });
    if (search) query.set("search", search);
    if (statusFilter) query.set("status", statusFilter);
    if (carrierFilter) query.set("carrier", carrierFilter);

    try {
      const [devicePayload, invoicePayload, ticketPayload, employeePayload] =
        await Promise.all([
          apiRequest<DeviceListResponse>(`/api/devices?${query.toString()}`),
          apiRequest<{ invoices: InvoiceWithDevice[] }>("/api/invoices"),
          apiRequest<{ tickets: TicketWithDevice[] }>("/api/tickets"),
          apiRequest<DeviceListResponse>(
            "/api/devices?page=1&limit=100&status=Active",
          ),
        ]);

      if (sequence !== requestSequence.current) return false;
      setDeviceResult(devicePayload);
      setInvoices(invoicePayload.invoices);
      setTickets(ticketPayload.tickets);
      setActiveDevices(employeePayload.devices);
      return true;
    } catch (error) {
      if (sequence === requestSequence.current) {
        notify(getErrorMessage(error), "error");
      }
      return false;
    } finally {
      if (sequence === requestSequence.current) setLoading(false);
    }
  }, [carrierFilter, notify, page, search, statusFilter]);

  useEffect(() => {
    void refreshData();
  }, [refreshData]);

  useEffect(() => {
    if (!searchInput.trim()) {
      setSearch("");
      setPage(1);
      return;
    }
    const timeout = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timeout);
  }, [searchInput]);

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(null), 5200);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  async function seedDemoData() {
    setSeeding(true);
    try {
      const result = await apiRequest<SeedResponse>("/api/seed", { method: "POST" });
      const refreshed = await refreshData();
      if (refreshed) {
        notify(
          `Demo data loaded: ${result.counts.devices} devices, ${result.counts.invoices} invoices, ${result.counts.tickets} tickets.`,
        );
      } else {
        notify("Demo data was seeded, but the dashboard could not refresh.", "error");
      }
    } catch (error) {
      notify(getErrorMessage(error), "error");
    } finally {
      setSeeding(false);
    }
  }

  async function createDevice(input: DeviceCreateInput) {
    try {
      await apiRequest<Device>("/api/devices", jsonRequest("POST", input));
      const refreshed = await refreshData();
      notify(
        refreshed ? "Device added to inventory." : "Device added, but dashboard refresh failed.",
        refreshed ? "success" : "error",
      );
    } catch (error) {
      notify(getErrorMessage(error), "error");
      throw error;
    }
  }

  async function updateDevice(id: string, input: DeviceUpdateInput) {
    try {
      await apiRequest<Device>(`/api/devices/${encodeURIComponent(id)}`, jsonRequest("PATCH", input));
      const refreshed = await refreshData();
      notify(
        refreshed ? "Device assignment and lifecycle updated." : "Device updated, but dashboard refresh failed.",
        refreshed ? "success" : "error",
      );
    } catch (error) {
      notify(getErrorMessage(error), "error");
      throw error;
    }
  }

  async function runAudit(): Promise<AuditSummary> {
    try {
      const result = await apiRequest<{ summary: AuditSummary }>(
        "/api/invoices/audit",
        { method: "POST" },
      );
      const refreshed = await refreshData();
      notify(
        refreshed ? "Carrier audit completed." : "Audit completed, but dashboard refresh failed.",
        refreshed ? "success" : "error",
      );
      return result.summary;
    } catch (error) {
      notify(getErrorMessage(error), "error");
      throw error;
    }
  }

  async function updateTicket(id: string, status: TicketStatus) {
    try {
      await apiRequest<TicketWithDevice>(
        `/api/tickets/${encodeURIComponent(id)}`,
        jsonRequest("PATCH", { status }),
      );
      const refreshed = await refreshData();
      notify(
        refreshed ? `Ticket marked ${status.toLowerCase()}.` : "Ticket updated, but dashboard refresh failed.",
        refreshed ? "success" : "error",
      );
    } catch (error) {
      notify(getErrorMessage(error), "error");
      throw error;
    }
  }

  async function submitEmployeeRequest(request: {
    deviceId: string;
    employeeName: string;
    type: TicketType;
    description: string;
  }) {
    try {
      await apiRequest<TicketWithDevice>("/api/tickets", jsonRequest("POST", request));
      const refreshed = await refreshData();
      notify(
        refreshed ? "Your request was submitted to the mobility team." : "Request submitted, but dashboard refresh failed.",
        refreshed ? "success" : "error",
      );
    } catch (error) {
      notify(getErrorMessage(error), "error");
      throw error;
    }
  }

  const kpis = deviceResult?.kpis;
  const tabItems: { id: AdminSection; label: string; icon: typeof Smartphone; count?: number }[] = [
    { id: "devices", label: "Device inventory", icon: Smartphone, count: deviceResult?.pagination.total },
    { id: "invoices", label: "Invoice auditor", icon: FileSearch, count: invoices.length },
    { id: "tickets", label: "Service requests", icon: ClipboardList, count: tickets.length },
  ];

  return (
    <main className="min-h-screen bg-[#f5f7fb] text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex min-h-[76px] max-w-[1440px] flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-7 lg:px-10">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-950 text-teal-300 shadow-lg shadow-slate-950/10">
              <Activity size={21} strokeWidth={2.2} />
            </div>
            <div>
              <p className="text-[17px] font-extrabold tracking-tight text-slate-950">TelecomPulse</p>
              <p className="text-[11px] font-medium tracking-wide text-slate-500">IMS Mobility & Expense Platform</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-3">
            <div className="flex rounded-xl border border-slate-200 bg-slate-50 p-1">
              <button
                className={`rounded-lg px-3 py-2 text-xs font-semibold transition sm:px-4 ${role === "admin" ? "bg-white text-slate-950 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}
                onClick={() => setRole("admin")}
                type="button"
              >
                Admin Console
              </button>
              <button
                className={`rounded-lg px-3 py-2 text-xs font-semibold transition sm:px-4 ${role === "employee" ? "bg-white text-slate-950 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}
                onClick={() => setRole("employee")}
                type="button"
              >
                Employee Self-Service
              </button>
            </div>
            <Button className="min-h-10 px-3 text-xs sm:px-4" disabled={seeding} onClick={seedDemoData}>
              {seeding ? <Loader2 className="animate-spin" size={15} /> : <Database size={15} />}
              <span className="hidden sm:inline">{seeding ? "Seeding…" : "Seed Demo Data"}</span>
              <span className="sm:hidden">{seeding ? "Seeding" : "Seed"}</span>
            </Button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1440px] px-4 pb-14 pt-7 sm:px-7 sm:pt-9 lg:px-10">
        {notice ? (
          <div
            className={`mb-5 flex items-start justify-between gap-3 rounded-2xl border px-4 py-3.5 shadow-sm ${notice.tone === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-rose-200 bg-rose-50 text-rose-900"}`}
            role="status"
          >
            <div className="flex items-start gap-2.5 text-sm font-medium">
              {notice.tone === "success" ? <CheckCircle2 className="mt-0.5 shrink-0" size={17} /> : <AlertTriangle className="mt-0.5 shrink-0" size={17} />}
              <span>{notice.message}</span>
            </div>
            <button aria-label="Dismiss notification" className="rounded-md p-1 opacity-70 hover:opacity-100" onClick={() => setNotice(null)} type="button">
              <X size={16} />
            </button>
          </div>
        ) : null}

        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-500">
              <Building2 size={14} />
              Enterprise mobility operations
              <span className="h-1 w-1 rounded-full bg-slate-300" />
              <span className="text-teal-700">India workspace</span>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
              {role === "admin" ? "Mobility command center" : "Welcome to your workspace"}
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-500">
              {role === "admin"
                ? "A clear view of company devices, carrier spend, invoice exceptions, and employee requests."
                : "Manage your corporate line and stay up to date with your mobility requests."}
            </p>
          </div>
          <button
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-600 shadow-sm transition hover:border-slate-300 hover:text-slate-900 disabled:opacity-50"
            disabled={loading}
            onClick={() => void refreshData()}
            type="button"
          >
            <RefreshCw className={loading ? "animate-spin" : ""} size={14} />
            Refresh data
          </button>
        </div>

        {role === "admin" ? (
          <>
            <div className="mb-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <KpiCard
                icon={<Smartphone size={19} />}
                label="Total managed devices"
                tone="teal"
                value={kpis?.totalDevices ?? 0}
                footer={
                  <span>{kpis?.activeDevices ?? 0} Active <span className="mx-1.5 text-slate-300">·</span> {kpis?.unassignedDevices ?? 0} Unassigned</span>
                }
              />
              <KpiCard
                icon={<CircleDollarSign size={20} />}
                label="Monthly carrier spend"
                tone="blue"
                value={formatINR(kpis?.totalMonthlySpendINR ?? 0)}
                footer={<span>Combined monthly plan limits</span>}
              />
              <KpiCard
                icon={<AlertTriangle size={19} />}
                label="Flagged invoice anomalies"
                tone="amber"
                value={kpis?.flaggedAnomaliesCount ?? 0}
                footer={<span>Ghost lines and overage alerts</span>}
                emphasis={(kpis?.flaggedAnomaliesCount ?? 0) > 0}
              />
              <KpiCard
                icon={<ArrowUpRight size={19} />}
                label="Identified cost savings"
                tone="violet"
                value={formatINR(kpis?.potentialSavingsINR ?? 0)}
                footer={<span>Recoverable from audited exceptions</span>}
                emphasis={(kpis?.potentialSavingsINR ?? 0) > 0}
              />
            </div>

            <nav aria-label="Admin dashboard sections" className="mb-6 flex gap-1 overflow-x-auto border-b border-slate-200">
              {tabItems.map(({ id, label, icon: Icon, count }) => (
                <button
                  aria-current={adminSection === id ? "page" : undefined}
                  className={`-mb-px inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition ${adminSection === id ? "border-teal-600 text-slate-950" : "border-transparent text-slate-500 hover:text-slate-800"}`}
                  key={id}
                  onClick={() => setAdminSection(id)}
                  type="button"
                >
                  <Icon size={16} />
                  {label}
                  <span className={`rounded-full px-2 py-0.5 text-[10px] ${adminSection === id ? "bg-teal-50 text-teal-800" : "bg-slate-100 text-slate-500"}`}>
                    {count ?? 0}
                  </span>
                </button>
              ))}
            </nav>

            {adminSection === "devices" ? (
              <DeviceInventory
                carrierFilter={carrierFilter}
                loading={loading}
                onCarrierChange={(value) => {
                  setCarrierFilter(value);
                  setPage(1);
                }}
                onCreate={createDevice}
                onPageChange={setPage}
                onSearchChange={setSearchInput}
                onStatusChange={(value) => {
                  setStatusFilter(value);
                  setPage(1);
                }}
                onUpdate={updateDevice}
                result={deviceResult}
                search={searchInput}
                statusFilter={statusFilter}
              />
            ) : adminSection === "invoices" ? (
              <InvoiceAuditor invoices={invoices} onRunAudit={runAudit} />
            ) : (
              <TicketQueue tickets={tickets} onUpdateStatus={updateTicket} />
            )}
          </>
        ) : (
          <EmployeeSelfService
            devices={activeDevices}
            invoices={invoices}
            onSubmitRequest={submitEmployeeRequest}
            tickets={tickets}
          />
        )}

        <footer className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5 text-xs text-slate-400">
          <span className="inline-flex items-center gap-2"><ShieldCheck size={14} /> TelecomPulse enterprise mobility controls</span>
          <span className="inline-flex items-center gap-1.5"><Activity size={13} /> Live workspace data <span className="mx-1">·</span> API connected</span>
        </footer>
      </div>
    </main>
  );
}

function KpiCard({
  icon,
  label,
  value,
  footer,
  tone,
  emphasis = false,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  footer: React.ReactNode;
  tone: "teal" | "blue" | "amber" | "violet";
  emphasis?: boolean;
}) {
  const tones = {
    teal: "bg-teal-50 text-teal-700",
    blue: "bg-blue-50 text-blue-700",
    amber: "bg-amber-50 text-amber-700",
    violet: "bg-violet-50 text-violet-700",
  };
  return (
    <article className={`rounded-2xl border bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${emphasis ? "border-amber-200" : "border-slate-200/80"}`}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold text-slate-500">{label}</p>
        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}>{icon}</div>
      </div>
      <p className={`mt-4 truncate text-2xl font-extrabold tracking-tight ${emphasis ? "text-rose-700" : "text-slate-950"}`}>{value}</p>
      <p className="mt-2 text-xs text-slate-500">{footer}</p>
    </article>
  );
}
