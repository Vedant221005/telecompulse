import { randomInt } from "node:crypto";
import { TicketType } from "@prisma/client";
import {
  errorResponse,
  internalErrorResponse,
  isNonEmptyString,
  isRecordNotFoundError,
  isUniqueConstraintError,
  readJsonObject,
} from "@/lib/api-response";
import { prisma } from "@/lib/prisma";

function isTicketType(value: unknown): value is TicketType {
  return Object.values(TicketType).some((type) => type === value);
}

async function createTicketCode() {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const ticketCode = `TKT-${randomInt(1000, 10000)}`;
    const existing = await prisma.ticket.findUnique({
      where: { ticketCode },
      select: { id: true },
    });
    if (!existing) return ticketCode;
  }
  throw new Error("Unable to generate a unique ticket code");
}

export async function GET() {
  try {
    const tickets = await prisma.ticket.findMany({
      include: { device: true },
      orderBy: { createdAt: "desc" },
    });
    return Response.json({ tickets });
  } catch (error) {
    return internalErrorResponse(error, "GET /api/tickets");
  }
}

export async function POST(request: Request) {
  const body = await readJsonObject(request);
  if (!body) {
    return errorResponse("Request body must be a valid JSON object", 400);
  }
  if (!isNonEmptyString(body.deviceId)) {
    return errorResponse("deviceId is required", 400);
  }
  if (!isTicketType(body.type)) {
    return errorResponse("Invalid ticket type", 400);
  }
  if (!isNonEmptyString(body.description)) {
    return errorResponse("description is required", 400);
  }
  if (
    body.employeeName !== undefined &&
    !isNonEmptyString(body.employeeName)
  ) {
    return errorResponse("employeeName must be a non-empty string", 400);
  }

  try {
    const device = await prisma.device.findUnique({
      where: { id: body.deviceId },
      select: { employeeName: true },
    });
    if (!device) {
      return errorResponse("Device not found", 404);
    }
    const employeeName =
      typeof body.employeeName === "string"
        ? body.employeeName.trim()
        : device.employeeName;
    if (!employeeName) {
      return errorResponse("employeeName is required for an unassigned device", 400);
    }

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const ticketCode = await createTicketCode();
      try {
        const ticket = await prisma.ticket.create({
          data: {
            ticketCode,
            deviceId: body.deviceId,
            employeeName,
            type: body.type,
            description: body.description.trim(),
          },
          include: { device: true },
        });
        return Response.json(ticket, { status: 201 });
      } catch (error) {
        if (!isUniqueConstraintError(error)) throw error;
      }
    }
    throw new Error("Unable to create ticket after code-generation retries");
  } catch (error) {
    if (isRecordNotFoundError(error)) {
      return errorResponse("Device not found", 404);
    }
    return internalErrorResponse(error, "POST /api/tickets");
  }
}
