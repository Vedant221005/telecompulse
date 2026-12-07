"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  CheckCircle2,
  CircleHelp,
  CreditCard,
  Send,
  Smartphone,
  Ticket as TicketIcon,
  Wifi,
} from "lucide-react";
import {
  AuditStatusBadge,
  Button,
  DeviceStatusBadge,
  EmptyState,
  FieldLabel,
  formatCarrier,
  formatINR,
  SectionHeading,
  Select,
  TicketStatusBadge,
} from "./ui";
import type {
  Device,
  InvoiceWithDevice,
  TicketType,
  TicketWithDevice,
} from "./types";

const requestTypes: TicketType[] = [
  "Plan_Upgrade",
  "International_Roaming",
  "Device_Repair",
  "Billing_Dispute",
];

export function EmployeeSelfService({
  devices,
  invoices,
  tickets,
  onSubmitRequest,
}: {
  devices: Device[];
  invoices: InvoiceWithDevice[];
  tickets: TicketWithDevice[];
  onSubmitRequest: (request: {
    deviceId: string;
    employeeName: string;
    type: TicketType;
    description: string;
  }) => Promise<void>;
}) {
  const employees = useMemo(
    () => devices.filter((device) => device.status === "Active" && device.employeeName),
    [devices],
  );
  const [selectedDeviceId, setSelectedDeviceId] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!employees.some((device) => device.id === selectedDeviceId)) {
      setSelectedDeviceId(employees[0]?.id ?? "");
    }
  }, [employees, selectedDeviceId]);

  const selectedDevice = employees.find((device) => device.id === selectedDeviceId);
  const currentInvoice = useMemo<InvoiceWithDevice | undefined>(() => {
    if (!selectedDevice) return undefined;
    return invoices
      .filter((invoice) => invoice.deviceId === selectedDevice.id)
      .sort((a, b) => b.billingMonth.localeCompare(a.billingMonth))[0];
  }, [invoices, selectedDevice]);

  const employeeTickets = useMemo(() => {
    if (!selectedDevice) return [];
    return tickets.filter(
      (ticket) =>
        ticket.deviceId === selectedDevice.id ||
        ticket.employeeName === selectedDevice.employeeName,
    );
  }, [selectedDevice, tickets]);

  async function submitRequest(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedDevice?.employeeName) return;

    const form = event.currentTarget;
    const formData = new FormData(form);
    setSubmitting(true);
    try {
      await onSubmitRequest({
        deviceId: selectedDevice.id,
        employeeName: selectedDevice.employeeName,
        type: String(formData.get("type")) as TicketType,
        description: String(formData.get("description") ?? "").trim(),
      });
      form.reset();
    } catch {
      return;
    } finally {
      setSubmitting(false);
    }
  }

  const dataCap = selectedDevice?.monthlyDataCapGB ?? 0;
  const dataUsed = currentInvoice?.dataUsedGB ?? 0;
  const usagePercent = dataCap > 0 ? Math.min((dataUsed / dataCap) * 100, 100) : 0;
  const usageTone =
    usagePercent >= 90 ? "bg-rose-500" : usagePercent >= 75 ? "bg-amber-500" : "bg-teal-500";

  return (
    <section>
      <SectionHeading
        description="Review your assigned corporate line and submit a request to the mobility team."
        eyebrow="Employee portal"
        title="Your mobility workspace"
        action={
          employees.length > 0 ? (
            <div className="w-full sm:w-72">
              <FieldLabel htmlFor="employee-device">View employee profile</FieldLabel>
              <Select
                id="employee-device"
                onChange={(event) => setSelectedDeviceId(event.target.value)}
                value={selectedDeviceId}
              >
                {employees.map((device) => (
                  <option key={device.id} value={device.id}>
                    {device.employeeName} · {device.department}
                  </option>
                ))}
              </Select>
            </div>
          ) : null
        }
      />

      {!selectedDevice ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          <EmptyState
            icon={<CircleHelp size={22} />}
            title="No active employee lines available"
            description="Seed demo data or assign an active device to an employee to preview self-service."
          />
        </div>
      ) : (
        <>
          <div className="grid gap-4 xl:grid-cols-[1.25fr_0.75fr]">
            <article className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 p-5 sm:p-7">
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-slate-950 text-white shadow-lg shadow-slate-950/10">
                    <Smartphone size={22} />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.14em] text-teal-700">Corporate device</p>
                    <h3 className="mt-1 text-xl font-bold tracking-tight text-slate-950">{selectedDevice.deviceModel}</h3>
                    <p className="mt-1 text-sm text-slate-500">{selectedDevice.employeeName} · {selectedDevice.department}</p>
                  </div>
                </div>
                <DeviceStatusBadge status={selectedDevice.status} />
              </div>

              <div className="grid gap-4 p-5 sm:grid-cols-2 sm:p-7">
                <InfoItem label="IMEI" value={selectedDevice.imei} />
                <InfoItem label="Phone number" value={selectedDevice.phoneNumber} />
                <InfoItem label="Carrier" value={formatCarrier(selectedDevice.carrier)} />
                <InfoItem label="Monthly plan limit" value={formatINR(selectedDevice.monthlyPlanLimitINR)} />
              </div>

              <div className="border-t border-slate-100 bg-slate-50/60 p-5 sm:p-7">
                <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Wifi className="text-teal-700" size={18} />
                    <p className="text-sm font-bold text-slate-900">Monthly data usage</p>
                  </div>
                  <p className="text-sm font-semibold text-slate-700">
                    {dataUsed.toFixed(1)} <span className="font-normal text-slate-400">/</span> {dataCap} GB
                  </p>
                </div>
                <div
                  aria-label={`${dataUsed} of ${dataCap} gigabytes used`}
                  aria-valuemax={dataCap}
                  aria-valuemin={0}
                  aria-valuenow={Math.min(dataUsed, dataCap)}
                  className="h-2.5 overflow-hidden rounded-full bg-slate-200"
                  role="progressbar"
                >
                  <div className={`h-full rounded-full transition-all ${usageTone}`} style={{ width: `${usagePercent}%` }} />
                </div>
                <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                  <span>{usagePercent.toFixed(0)}% of data allowance used</span>
                  <span>{Math.max(dataCap - dataUsed, 0).toFixed(1)} GB remaining</span>
                </div>
              </div>
            </article>

            <article className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-7">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-teal-700">Latest statement</p>
                  <h3 className="mt-1 text-lg font-bold text-slate-950">Current bill status</h3>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                  <CreditCard size={19} />
                </div>
              </div>
              {currentInvoice ? (
                <>
                  <p className="mt-7 text-3xl font-bold tracking-tight text-slate-950">{formatINR(currentInvoice.billedAmountINR)}</p>
                  <p className="mt-1 text-sm text-slate-500">{currentInvoice.billingMonth} carrier bill</p>
                  <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-100 pt-4">
                    <span className="text-sm text-slate-500">Audit status</span>
                    <AuditStatusBadge status={currentInvoice.auditStatus} />
                  </div>
                  {currentInvoice.auditStatus !== "Normal" ? (
                    <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2.5 text-xs leading-5 text-amber-800">{currentInvoice.auditNotes}</p>
                  ) : (
                    <p className="mt-3 rounded-xl bg-emerald-50 px-3 py-2.5 text-xs leading-5 text-emerald-800">
                      Your current bill is within the policy checks.
                    </p>
                  )}
                </>
              ) : (
                <div className="mt-8 rounded-2xl bg-slate-50 p-4 text-sm leading-6 text-slate-500">
                  No carrier invoice is available for this line yet.
                </div>
              )}
              <div className="mt-5 flex items-center gap-2 text-xs text-slate-400">
                <ArrowUpRight size={14} /> Invoice details are refreshed from the carrier audit feed.
              </div>
            </article>
          </div>

          <div className="mt-6 grid items-start gap-5 xl:grid-cols-[0.85fr_1.15fr]">
            <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-7">
              <div className="mb-5 flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
                  <Send size={18} />
                </div>
                <div>
                  <h3 className="font-bold text-slate-950">Submit self-service request</h3>
                  <p className="mt-1 text-sm leading-5 text-slate-500">Your mobility team will review and respond.</p>
                </div>
              </div>
              <form className="space-y-4" onSubmit={submitRequest}>
                <div>
                  <FieldLabel htmlFor="request-type">Request type</FieldLabel>
                  <Select id="request-type" name="type" defaultValue="Plan_Upgrade">
                    {requestTypes.map((type) => (
                      <option key={type} value={type}>{type.replaceAll("_", " ")}</option>
                    ))}
                  </Select>
                </div>
                <div>
                  <FieldLabel htmlFor="request-description">Description</FieldLabel>
                  <textarea
                    className="min-h-28 w-full resize-y rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                    id="request-description"
                    name="description"
                    placeholder="Tell us what you need and include any helpful details…"
                    required
                    rows={4}
                  />
                </div>
                <Button className="w-full" disabled={submitting}>
                  {submitting ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" /> : <Send size={15} />}
                  {submitting ? "Submitting request…" : "Submit request"}
                </Button>
              </form>
            </section>

            <section>
              <div className="mb-4 flex items-end justify-between gap-3">
                <div>
                  <p className="mb-1 text-xs font-bold uppercase tracking-[0.16em] text-teal-700">Request history</p>
                  <h3 className="text-lg font-bold text-slate-950">Your submitted tickets</h3>
                </div>
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">{employeeTickets.length} total</span>
              </div>
              {employeeTickets.length === 0 ? (
                <div className="rounded-2xl border border-slate-200/80 bg-white shadow-sm">
                  <EmptyState
                    icon={<TicketIcon size={21} />}
                    title="No requests yet"
                    description="Requests you submit will appear here with their latest status."
                  />
                </div>
              ) : (
                <div className="space-y-3">
                  {employeeTickets.map((ticket) => (
                    <article className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5" key={ticket.id}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-slate-500">{ticket.ticketCode}</span>
                          <TicketStatusBadge status={ticket.status} />
                        </div>
                        <span className="text-xs text-slate-400">{new Date(ticket.createdAt).toLocaleDateString("en-IN")}</span>
                      </div>
                      <h4 className="mt-3 font-semibold text-slate-900">{ticket.type.replaceAll("_", " ")}</h4>
                      <p className="mt-1 text-sm leading-5 text-slate-500">{ticket.description}</p>
                    </article>
                  ))}
                </div>
              )}
              <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-400">
                <CheckCircle2 size={13} /> The queue refreshes automatically after you submit a request.
              </p>
            </section>
          </div>
        </>
      )}
    </section>
  );
}

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{label}</p>
      <p className="mt-1 break-all text-sm font-semibold text-slate-800">{value}</p>
    </div>
  );
}
