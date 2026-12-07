import { AuditStatus, DeviceStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export async function POST() {
  try {
    const invoices = await prisma.invoice.findMany({
      include: { device: true },
    });
    let normalCount = 0;
    let overageCount = 0;
    let ghostLineCount = 0;
    let potentialSavingsINR = 0;

    const updateOperations = invoices.map((invoice) => {
      let auditStatus: AuditStatus;
      let auditNotes: string;
      let invoiceSavings = 0;

      if (
        invoice.device.status === DeviceStatus.Unassigned ||
        invoice.device.status === DeviceStatus.Terminated
      ) {
        auditStatus = AuditStatus.Ghost_Line_Alert;
        invoiceSavings = invoice.billedAmountINR;
        auditNotes = `Ghost line: device status is ${invoice.device.status}; billed INR ${invoice.billedAmountINR} should be reviewed.`;
        ghostLineCount += 1;
      } else {
        const reasons: string[] = [];
        if (invoice.billedAmountINR > invoice.device.monthlyPlanLimitINR) {
          reasons.push(
            `billed amount INR ${invoice.billedAmountINR} exceeds plan limit INR ${invoice.device.monthlyPlanLimitINR}`,
          );
        }
        if (invoice.dataUsedGB > invoice.device.monthlyDataCapGB) {
          reasons.push(
            `data usage ${invoice.dataUsedGB} GB exceeds cap ${invoice.device.monthlyDataCapGB} GB`,
          );
        }

        if (reasons.length > 0) {
          auditStatus = AuditStatus.Overage_Alert;
          invoiceSavings = Math.max(
            0,
            invoice.billedAmountINR - invoice.device.monthlyPlanLimitINR,
          );
          auditNotes = `Overage alert: ${reasons.join("; ")}.`;
          overageCount += 1;
        } else {
          auditStatus = AuditStatus.Normal;
          auditNotes = "Within plan limits; no billing or data overage detected.";
          normalCount += 1;
        }
      }

      potentialSavingsINR += invoiceSavings;
      return prisma.invoice.update({
        where: { id: invoice.id },
        data: {
          auditStatus,
          auditNotes,
          potentialSavingsINR: invoiceSavings,
        },
      });
    });

    await prisma.$transaction(updateOperations, {
      maxWait: 10000,
      timeout: 15000,
    });

    const summary = {
      totalInvoices: invoices.length,
      normalCount,
      overageCount,
      ghostLineCount,
      potentialSavingsINR,
    };

    return Response.json({ summary });
  } catch (error) {
    console.error(
      "POST /api/invoices/audit failed:",
      error instanceof Error ? error.message : error,
      error,
    );
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
