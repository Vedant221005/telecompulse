import { DeviceStatus } from "@prisma/client";
import {
  errorResponse,
  internalErrorResponse,
  isRecordNotFoundError,
  readJsonObject,
} from "@/lib/api-response";
import { prisma } from "@/lib/prisma";

function isDeviceStatus(value: unknown): value is DeviceStatus {
  return Object.values(DeviceStatus).some((status) => status === value);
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

  const data: {
    status?: DeviceStatus;
    employeeName?: string | null;
    employeeEmail?: string | null;
  } = {};
  if (body.status !== undefined) {
    if (!isDeviceStatus(body.status)) {
      return errorResponse("Invalid device status", 400);
    }
    data.status = body.status;
  }
  if (body.employeeName !== undefined) {
    if (body.employeeName !== null && typeof body.employeeName !== "string") {
      return errorResponse("employeeName must be a string or null", 400);
    }
    data.employeeName = body.employeeName;
  }
  if (body.employeeEmail !== undefined) {
    if (body.employeeEmail !== null && typeof body.employeeEmail !== "string") {
      return errorResponse("employeeEmail must be a string or null", 400);
    }
    data.employeeEmail = body.employeeEmail;
  }
  if (Object.keys(data).length === 0) {
    return errorResponse("Provide a status or employee assignment field to update", 400);
  }

  try {
    const device = await prisma.device.update({ where: { id }, data });
    return Response.json(device);
  } catch (error) {
    if (isRecordNotFoundError(error)) {
      return errorResponse("Device not found", 404);
    }
    return internalErrorResponse(error, "PATCH /api/devices/[id]");
  }
}
