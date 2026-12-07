import { AuditStatus } from "@prisma/client";
import { internalErrorResponse } from "@/lib/api-response";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const invoices = await prisma.invoice.findMany({
      include: { device: true },
      orderBy: { createdAt: "desc" },
    });

    invoices.sort((a, b) => {
      const aIsAnomaly = a.auditStatus !== AuditStatus.Normal;
      const bIsAnomaly = b.auditStatus !== AuditStatus.Normal;
      if (aIsAnomaly !== bIsAnomaly) return aIsAnomaly ? -1 : 1;
      return b.createdAt.getTime() - a.createdAt.getTime();
    });

    return Response.json({ invoices });
  } catch (error) {
    return internalErrorResponse(error, "GET /api/invoices");
  }
}
