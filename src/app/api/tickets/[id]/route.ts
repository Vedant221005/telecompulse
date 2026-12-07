import { TicketStatus } from "@prisma/client";
import {
  errorResponse,
  internalErrorResponse,
  isRecordNotFoundError,
  readJsonObject,
} from "@/lib/api-response";
import { prisma } from "@/lib/prisma";

function isTicketStatus(value: unknown): value is TicketStatus {
  return Object.values(TicketStatus).some((status) => status === value);
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const body = await readJsonObject(request);
  if (!body) {
    return errorResponse("Request body must be a valid JSON object", 400);
  }
  if (!isTicketStatus(body.status)) {
    return errorResponse("A valid ticket status is required", 400);
  }

  try {
    const ticket = await prisma.ticket.update({
      where: { id },
      data: { status: body.status },
      include: { device: true },
    });
    return Response.json(ticket);
  } catch (error) {
    if (isRecordNotFoundError(error)) {
      return errorResponse("Ticket not found", 404);
    }
    return internalErrorResponse(error, "PATCH /api/tickets/[id]");
  }
}
