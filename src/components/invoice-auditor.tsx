"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  FileSearch,
  Search,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import {
  AuditStatusBadge,
  Button,
  EmptyState,
  formatCarrier,
  formatINR,
  SectionHeading,
  Select,
  TextInput,
} from "./ui";
import type { AuditStatus, AuditSummary, InvoiceWithDevice } from "./types";

const auditStatuses: AuditStatus[] = ["Normal", "Overage_Alert", "Ghost_Line_Alert"];

function formatAuditLabel(status: AuditStatus) {
  return {
    Normal: "Normal",
    Overage_Alert: "Overage alert",
    Ghost_Line_Alert: "Ghost line alert",
  }[status];
}

export function InvoiceAuditor({
  invoices,
  onRunAudit,
}: {
  invoices: InvoiceWithDevice[];
  onRunAudit: () => Promise<AuditSummary>;
}) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [running, setRunning] = useState(false);
  const [summary, setSummary] = useState<AuditSummary | null>(null);

  const filteredInvoices = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    return invoices.filter((invoice) => {
      const matchesStatus = !statusFilter || invoice.auditStatus === statusFilter;
      const matchesQuery =
        !normalizedQuery ||
        [
          invoice.phoneNumber,
          invoice.device.employeeName ?? "",
          invoice.device.deviceModel,
          invoice.carrier,
          invoice.auditNotes,
          invoice.billingMonth,
        ].some((value) => value.toLocaleLowerCase().includes(normalizedQuery));
      return matchesStatus && matchesQuery;
    });
  }, [invoices, query, statusFilter]);

  async function runAudit() {
    setRunning(true);
    try {
      const result = await onRunAudit();
      setSummary(result);
    } catch {
      return;
    } finally {
      setRunning(false);
    }
  }

  return (
    <section>
      <SectionHeading
        description="Compare carrier charges and data usage against each line's policy limits."
        eyebrow="Spend controls"
        title="Carrier invoice auditor"
        action={
          <Button className="min-h-11" disabled={running} onClick={runAudit}>
            {running ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
            ) : (
              <Sparkles size={16} />
            )}
            {running ? "Auditing invoices…" : "Run automated carrier audit"}
          </Button>
        }
      />

      {summary ? (
        <div className="mb-5 grid gap-3 rounded-2xl border border-teal-200 bg-teal-50/80 p-4 sm:grid-cols-[1fr_auto] sm:items-center">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-teal-700 shadow-sm">
              <CheckCircle2 size={19} />
            </div>
            <div>
              <p className="font-bold text-teal-950">Audit complete · {summary.totalInvoices} invoices reviewed</p>
              <p className="mt-1 text-sm leading-6 text-teal-800">
                {summary.ghostLineCount} ghost lines · {summary.overageCount} overages · {summary.normalCount} normal
              </p>
            </div>
          </div>
          <div className="rounded-xl bg-white/80 px-4 py-2.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">Potential recovery</p>
            <p className="mt-0.5 text-lg font-bold text-teal-950">{formatINR(summary.potentialSavingsINR)}</p>
          </div>
        </div>
      ) : null}

      <div className="mb-4 grid gap-3 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm sm:grid-cols-[minmax(220px,1fr)_220px_auto]">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
          <TextInput
            aria-label="Search invoices"
            className="pl-10"
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search phone, employee, or notes"
            value={query}
          />
        </div>
        <Select aria-label="Filter by audit status" onChange={(event) => setStatusFilter(event.target.value)} value={statusFilter}>
          <option value="">All audit statuses</option>
          {auditStatuses.map((status) => <option key={status} value={status}>{formatAuditLabel(status)}</option>)}
        </Select>
        <div className="flex items-center justify-center px-2 text-sm text-slate-500 sm:justify-end">
          <span className="font-semibold text-slate-800">{filteredInvoices.length}</span>
          <span className="ml-1">of {invoices.length} invoices</span>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        {filteredInvoices.length === 0 ? (
          <EmptyState
            icon={<FileSearch size={22} />}
            title={invoices.length === 0 ? "No invoices to audit" : "No invoices match"}
            description={invoices.length === 0 ? "Seed demo data to load sample carrier invoices." : "Try a different search or audit status filter."}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1390px] text-left text-sm">
              <thead className="bg-slate-50/80 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Line / employee</th>
                  <th className="px-4 py-3.5">Carrier</th>
                  <th className="px-4 py-3.5">Plan vs. billed</th>
                  <th className="px-4 py-3.5">Data usage</th>
                  <th className="px-4 py-3.5">Audit status</th>
                  <th className="px-4 py-3.5">Potential savings</th>
                  <th className="px-5 py-3.5">Audit notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredInvoices.map((invoice) => (
                  <tr className="align-top transition hover:bg-slate-50/70" key={invoice.id}>
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-900">{invoice.phoneNumber}</p>
                      <p className="mt-1 text-xs text-slate-500">{invoice.device.employeeName ?? "Unassigned line"} · {invoice.billingMonth}</p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-slate-700">{formatCarrier(invoice.carrier)}</td>
                    <td className="whitespace-nowrap px-4 py-4">
                      <p className="text-xs text-slate-500">Limit {formatINR(invoice.device.monthlyPlanLimitINR)}</p>
                      <p className={`mt-1 font-semibold ${invoice.billedAmountINR > invoice.device.monthlyPlanLimitINR ? "text-rose-700" : "text-slate-800"}`}>
                        Billed {formatINR(invoice.billedAmountINR)}
                      </p>
                      {invoice.roamingChargesINR > 0 ? (
                        <p className="mt-1 text-[11px] text-slate-500">Roaming {formatINR(invoice.roamingChargesINR)}</p>
                      ) : null}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4">
                      <p className={`font-semibold ${invoice.dataUsedGB > invoice.device.monthlyDataCapGB ? "text-rose-700" : "text-slate-800"}`}>
                        {invoice.dataUsedGB.toFixed(1)} / {invoice.device.monthlyDataCapGB} GB
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4"><AuditStatusBadge status={invoice.auditStatus} /></td>
                    <td className="whitespace-nowrap px-4 py-4 font-semibold text-slate-800">{formatINR(invoice.potentialSavingsINR)}</td>
                    <td className="max-w-[290px] px-5 py-4">
                      <div className="flex items-start gap-2 text-xs leading-5 text-slate-600">
                        {invoice.auditStatus === "Ghost_Line_Alert" ? (
                          <ShieldAlert className="mt-0.5 shrink-0 text-rose-500" size={15} />
                        ) : invoice.auditStatus === "Overage_Alert" ? (
                          <AlertTriangle className="mt-0.5 shrink-0 text-amber-500" size={15} />
                        ) : (
                          <CheckCircle2 className="mt-0.5 shrink-0 text-emerald-500" size={15} />
                        )}
                        <span className="line-clamp-3">{invoice.auditNotes}</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
