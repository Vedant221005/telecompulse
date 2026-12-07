"use client";

import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Laptop,
  Plus,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import {
  Button,
  DeviceStatusBadge,
  EmptyState,
  FieldLabel,
  formatCarrier,
  formatINR,
  Modal,
  Select,
  TextInput,
} from "./ui";
import type {
  Carrier,
  Device,
  DeviceCreateInput,
  DeviceListResponse,
  DeviceStatus,
  DeviceUpdateInput,
} from "./types";

const carriers: Carrier[] = [
  "Jio_Business",
  "Airtel_Corporate",
  "Vi_Enterprise",
];
const statuses: DeviceStatus[] = ["Active", "In_Repair", "Unassigned", "Terminated"];

function DeviceForm({
  device,
  onCreate,
  onUpdate,
  onCancel,
}: {
  device?: Device;
  onCreate?: (data: DeviceCreateInput) => Promise<void>;
  onUpdate?: (data: DeviceUpdateInput) => Promise<void>;
  onCancel: () => void;
}) {
  const [saving, setSaving] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setSaving(true);

    try {
      if (device) {
        if (!onUpdate) throw new Error("Device update handler is unavailable.");
        await onUpdate({
          status: String(formData.get("status")) as DeviceStatus,
          employeeName: String(formData.get("employeeName") ?? "").trim() || null,
          employeeEmail: String(formData.get("employeeEmail") ?? "").trim() || null,
        });
      } else {
        if (!onCreate) throw new Error("Device creation handler is unavailable.");
        await onCreate({
          imei: String(formData.get("imei") ?? "").trim(),
          deviceModel: String(formData.get("deviceModel") ?? "").trim(),
          employeeName: String(formData.get("employeeName") ?? "").trim() || null,
          employeeEmail: String(formData.get("employeeEmail") ?? "").trim() || null,
          department: String(formData.get("department") ?? "").trim(),
          carrier: String(formData.get("carrier")) as Carrier,
          phoneNumber: String(formData.get("phoneNumber") ?? "").trim(),
          monthlyPlanLimitINR: Number(formData.get("monthlyPlanLimitINR")),
          monthlyDataCapGB: Number(formData.get("monthlyDataCapGB")),
          status: String(formData.get("status")) as DeviceStatus,
        });
      }
      onCancel();
    } catch {
      return;
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="space-y-4" onSubmit={submit}>
      {!device ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <FieldLabel htmlFor="imei">IMEI</FieldLabel>
            <TextInput id="imei" name="imei" required minLength={8} placeholder="15-digit IMEI" />
          </div>
          <div>
            <FieldLabel htmlFor="deviceModel">Device model</FieldLabel>
            <TextInput id="deviceModel" name="deviceModel" required placeholder="e.g. iPhone 15" />
          </div>
          <div>
            <FieldLabel htmlFor="department">Department</FieldLabel>
            <TextInput id="department" name="department" required placeholder="e.g. Engineering" />
          </div>
          <div>
            <FieldLabel htmlFor="phoneNumber">Phone number</FieldLabel>
            <TextInput id="phoneNumber" name="phoneNumber" required placeholder="+91-90000-00000" />
          </div>
          <div>
            <FieldLabel htmlFor="carrier">Carrier</FieldLabel>
            <Select id="carrier" name="carrier" defaultValue={carriers[0]}>
              {carriers.map((carrier) => (
                <option key={carrier} value={carrier}>{formatCarrier(carrier)}</option>
              ))}
            </Select>
          </div>
          <div>
            <FieldLabel htmlFor="status">Lifecycle status</FieldLabel>
            <Select id="status" name="status" defaultValue="Active">
              {statuses.map((status) => (
                <option key={status} value={status}>{status.replaceAll("_", " ")}</option>
              ))}
            </Select>
          </div>
          <div>
            <FieldLabel htmlFor="monthlyPlanLimitINR">Monthly plan limit (₹)</FieldLabel>
            <TextInput id="monthlyPlanLimitINR" name="monthlyPlanLimitINR" type="number" min="0" step="1" required />
          </div>
          <div>
            <FieldLabel htmlFor="monthlyDataCapGB">Monthly data cap (GB)</FieldLabel>
            <TextInput id="monthlyDataCapGB" name="monthlyDataCapGB" type="number" min="0" step="1" required />
          </div>
        </div>
      ) : (
        <div className="rounded-2xl bg-slate-50 p-4">
          <p className="font-semibold text-slate-900">{device.deviceModel}</p>
          <p className="mt-1 text-sm text-slate-500">{device.phoneNumber} · IMEI {device.imei}</p>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <FieldLabel htmlFor="employeeName">Employee name</FieldLabel>
          <TextInput
            id="employeeName"
            name="employeeName"
            defaultValue={device?.employeeName ?? ""}
            placeholder="Leave blank if unassigned"
          />
        </div>
        <div>
          <FieldLabel htmlFor="employeeEmail">Employee email</FieldLabel>
          <TextInput
            id="employeeEmail"
            name="employeeEmail"
            type="email"
            defaultValue={device?.employeeEmail ?? ""}
            placeholder="name@company.com"
          />
        </div>
      </div>

      {device ? (
        <div>
          <FieldLabel htmlFor="status">Lifecycle status</FieldLabel>
          <Select id="status" name="status" defaultValue={device.status}>
            {statuses.map((status) => (
              <option key={status} value={status}>{status.replaceAll("_", " ")}</option>
            ))}
          </Select>
        </div>
      ) : null}

      <div className="flex flex-col-reverse justify-end gap-2 border-t border-slate-100 pt-4 sm:flex-row">
        <Button type="button" variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={saving}>
          {saving ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" /> : null}
          {device ? "Save changes" : "Add device"}
        </Button>
      </div>
    </form>
  );
}

export function DeviceInventory({
  result,
  loading,
  search,
  statusFilter,
  carrierFilter,
  onSearchChange,
  onStatusChange,
  onCarrierChange,
  onPageChange,
  onCreate,
  onUpdate,
}: {
  result: DeviceListResponse | null;
  loading: boolean;
  search: string;
  statusFilter: string;
  carrierFilter: string;
  onSearchChange: (value: string) => void;
  onStatusChange: (value: string) => void;
  onCarrierChange: (value: string) => void;
  onPageChange: (page: number) => void;
  onCreate: (data: DeviceCreateInput) => Promise<void>;
  onUpdate: (id: string, data: DeviceUpdateInput) => Promise<void>;
}) {
  const [addOpen, setAddOpen] = useState(false);
  const [editingDevice, setEditingDevice] = useState<Device | null>(null);
  const devices = result?.devices ?? [];
  const pagination = result?.pagination;
  const totalPages = Math.max(pagination?.totalPages ?? 0, 1);

  return (
    <section>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-1 text-xs font-bold uppercase tracking-[0.16em] text-teal-700">Asset operations</p>
          <h2 className="text-xl font-bold tracking-tight text-slate-950 sm:text-2xl">Device inventory & lifecycle</h2>
          <p className="mt-1.5 text-sm text-slate-500">Search, assign, and manage corporate lines across teams.</p>
        </div>
        <Button onClick={() => setAddOpen(true)}>
          <Plus size={17} />
          Add device
        </Button>
      </div>

      <div className="mb-4 grid gap-3 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm sm:grid-cols-[minmax(220px,1fr)_190px_190px]">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
          <TextInput
            aria-label="Search by employee, IMEI, or phone number"
            className="pl-10"
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search employee, IMEI or phone"
            value={search}
          />
        </div>
        <Select aria-label="Filter by device status" onChange={(event) => onStatusChange(event.target.value)} value={statusFilter}>
          <option value="">All statuses</option>
          {statuses.map((status) => <option key={status} value={status}>{status.replaceAll("_", " ")}</option>)}
        </Select>
        <Select aria-label="Filter by carrier" onChange={(event) => onCarrierChange(event.target.value)} value={carrierFilter}>
          <option value="">All carriers</option>
          {carriers.map((carrier) => <option key={carrier} value={carrier}>{formatCarrier(carrier)}</option>)}
        </Select>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
            <SlidersHorizontal size={16} className="text-slate-400" />
            {pagination?.total ?? 0} managed lines
          </div>
          {loading ? <span className="text-xs font-medium text-slate-400">Updating…</span> : null}
        </div>
        {devices.length === 0 ? (
          <EmptyState
            icon={<Laptop size={22} />}
            title={loading ? "Loading inventory" : "No devices found"}
            description={loading ? "Fetching the latest line inventory." : "Try adjusting the filters or add a device to get started."}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] text-left text-sm">
                <thead className="bg-slate-50/80 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Employee / device</th>
                    <th className="px-4 py-3.5">Phone number</th>
                    <th className="px-4 py-3.5">Carrier</th>
                    <th className="px-4 py-3.5">Monthly plan</th>
                    <th className="px-4 py-3.5">Lifecycle</th>
                    <th className="px-5 py-3.5 text-right">Manage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {devices.map((device) => (
                    <tr className="transition hover:bg-slate-50/70" key={device.id}>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                            <Briefcase size={18} />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-slate-900">{device.employeeName ?? "Unassigned line"}</p>
                            <p className="mt-0.5 truncate text-xs text-slate-500">{device.deviceModel} · {device.department}</p>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 font-medium text-slate-700">{device.phoneNumber}</td>
                      <td className="whitespace-nowrap px-4 py-4 text-slate-600">{formatCarrier(device.carrier)}</td>
                      <td className="whitespace-nowrap px-4 py-4">
                        <p className="font-semibold text-slate-800">{formatINR(device.monthlyPlanLimitINR)}</p>
                        <p className="mt-0.5 text-xs text-slate-500">{device.monthlyDataCapGB} GB data</p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4"><DeviceStatusBadge status={device.status} /></td>
                      <td className="px-5 py-4 text-right">
                        <Button
                          aria-label={`Assign or change status for ${device.phoneNumber}`}
                          className="min-h-9 px-3 text-xs"
                          onClick={() => setEditingDevice(device)}
                          variant="secondary"
                        >
                          Manage
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-4">
              <p className="text-sm text-slate-500">
                Showing {pagination && pagination.total > 0 ? (pagination.page - 1) * pagination.limit + 1 : 0}–{Math.min((pagination?.page ?? 1) * (pagination?.limit ?? 10), pagination?.total ?? 0)} of {pagination?.total ?? 0}
              </p>
              <div className="flex items-center gap-3">
                <Button
                  className="min-h-9 px-3 text-xs"
                  disabled={!pagination || pagination.page <= 1 || loading}
                  onClick={() => onPageChange((pagination?.page ?? 1) - 1)}
                  variant="secondary"
                >
                  <ArrowLeft size={14} /> Previous
                </Button>
                <span className="whitespace-nowrap text-xs font-semibold text-slate-500">
                  Page {pagination?.page ?? 1} of {totalPages}
                </span>
                <Button
                  className="min-h-9 px-3 text-xs"
                  disabled={!pagination || pagination.page >= pagination.totalPages || loading}
                  onClick={() => onPageChange((pagination?.page ?? 1) + 1)}
                  variant="secondary"
                >
                  Next <ArrowRight size={14} />
                </Button>
              </div>
            </div>
          </>
        )}
      </div>

      {addOpen ? (
        <Modal
          description="Register a corporate line and define its policy limits."
          onClose={() => setAddOpen(false)}
          title="Add a managed device"
        >
          <DeviceForm onCancel={() => setAddOpen(false)} onCreate={onCreate} />
        </Modal>
      ) : null}
      {editingDevice ? (
        <Modal
          description="Update lifecycle status or employee assignment for this line."
          onClose={() => setEditingDevice(null)}
          title="Manage device assignment"
        >
          <DeviceForm
            device={editingDevice}
            onCancel={() => setEditingDevice(null)}
            onUpdate={(data) => onUpdate(editingDevice.id, data)}
          />
        </Modal>
      ) : null}
    </section>
  );
}
