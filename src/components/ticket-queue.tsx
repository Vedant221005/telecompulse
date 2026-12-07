"use client";

import { useState } from "react";
import {
  Check,
  CheckCheck,
  Clock3,
  Ticket as TicketIcon,
} from "lucide-react";
import {
  Button,
  EmptyState,
  formatCarrier,
  SectionHeading,
  TicketStatusBadge,
} from "./ui";
import type { TicketStatus, TicketWithDevice } from "./types";

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function TicketQueue({
  tickets,
  onUpdateStatus,
}: {
  tickets: TicketWithDevice[];
  onUpdateStatus: (id: string, status: TicketStatus) => Promise<void>;
}) {
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  async function updateStatus(ticket: TicketWithDevice, status: TicketStatus) {
    setUpdatingId(ticket.id);
    try {
      await onUpdateStatus(ticket.id, status);
    } catch {
      return;
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <section>
      <SectionHeading
        description="Review employee service requests and move each request through approval and resolution."
        eyebrow="Employee support"
        title="Service request queue"
      />

      {tickets.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          <EmptyState
            icon={<TicketIcon size={22} />}
            title="Your queue is clear"
            description="New plan, roaming, device, and billing requests will appear here."
          />
        </div>
      ) : (
        <div className="grid gap-3">
          {tickets.map((ticket) => {
            const busy = updatingId === ticket.id;
            return (
              <article
                className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:border-slate-300 sm:p-6"
                key={ticket.id}
              >
                <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-bold text-slate-600">{ticket.ticketCode}</span>
                      <TicketStatusBadge status={ticket.status} />
                      <span className="text-xs text-slate-400">{formatDate(ticket.createdAt)}</span>
                    </div>
                    <h3 className="mt-3 text-base font-bold text-slate-900">
                      {ticket.type.replaceAll("_", " ")}
                    </h3>
                    <p className="mt-1.5 max-w-3xl text-sm leading-6 text-slate-600">{ticket.description}</p>
                    <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="font-semibold text-slate-700">{ticket.employeeName}</span>
                        <span>· {ticket.device.department}</span>
                      </span>
                      <span>{ticket.device.deviceModel} · {ticket.device.phoneNumber}</span>
                      <span>{formatCarrier(ticket.device.carrier)}</span>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap gap-2 lg:justify-end">
                    {ticket.status === "Open" ? (
                      <Button
                        className="min-h-9 px-3 text-xs"
                        disabled={busy}
                        onClick={() => updateStatus(ticket, "Approved")}
                        variant="secondary"
                      >
                        {busy ? <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-slate-300 border-t-slate-700" /> : <Check size={14} />}
                        Approve
                      </Button>
                    ) : null}
                    {ticket.status !== "Resolved" ? (
                      <Button
                        className="min-h-9 px-3 text-xs"
                        disabled={busy}
                        onClick={() => updateStatus(ticket, "Resolved")}
                      >
                        {busy ? <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" /> : <CheckCheck size={14} />}
                        Resolve
                      </Button>
                    ) : (
                      <span className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-emerald-50 px-3 text-xs font-semibold text-emerald-700">
                        <Clock3 size={14} /> Closed
                      </span>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
