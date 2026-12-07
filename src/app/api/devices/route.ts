import { AuditStatus, Carrier, DeviceStatus, Prisma } from "@prisma/client";
import {
  errorResponse,
  internalErrorResponse,
  isNonEmptyString,
  isUniqueConstraintError,
  readJsonObject,
} from "@/lib/api-response";
import { prisma } from "@/lib/prisma";

function isDeviceStatus(value: unknown): value is DeviceStatus {
  return Object.values(DeviceStatus).some((status) => status === value);
}

function isCarrier(value: unknown): value is Carrier {
  return Object.values(Carrier).some((carrier) => carrier === value);
}

function parsePositiveInteger(value: string | null, fallback: number) {
  if (value === null) return fallback;
  if (!/^[1-9]\d*$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parsePositiveInteger(searchParams.get("page"), 1);
    const limit = parsePositiveInteger(searchParams.get("limit"), 10);
    const search = searchParams.get("search")?.trim() ?? "";
    const statusValue = searchParams.get("status");
    const carrierValue = searchParams.get("carrier");

    if (
      page === null ||
      limit === null ||
      limit > 100 ||
      !Number.isSafeInteger((page - 1) * limit)
    ) {
      return errorResponse("page and limit must be positive integers; limit cannot exceed 100", 400);
    }
    if (statusValue !== null && !isDeviceStatus(statusValue)) {
      return errorResponse("Invalid device status", 400);
    }
    if (carrierValue !== null && !isCarrier(carrierValue)) {
      return errorResponse("Invalid carrier", 400);
    }

    const where: Prisma.DeviceWhereInput = {};
    if (search) {
      where.OR = [
        { employeeName: { contains: search, mode: "insensitive" } },
        { imei: { contains: search, mode: "insensitive" } },
        { phoneNumber: { contains: search, mode: "insensitive" } },
      ];
    }
    if (statusValue !== null) where.status = statusValue;
    if (carrierValue !== null) where.carrier = carrierValue;

    const [
      devices,
      total,
      totalDevices,
      activeDevices,
      unassignedDevices,
      monthlySpend,
      flaggedAnomaliesCount,
      savings,
    ] = await Promise.all([
      prisma.device.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: "desc" },
      }),
      prisma.device.count({ where }),
      prisma.device.count(),
      prisma.device.count({ where: { status: DeviceStatus.Active } }),
      prisma.device.count({ where: { status: DeviceStatus.Unassigned } }),
      prisma.device.aggregate({ _sum: { monthlyPlanLimitINR: true } }),
      prisma.invoice.count({
        where: { auditStatus: { not: AuditStatus.Normal } },
      }),
      prisma.invoice.aggregate({ _sum: { potentialSavingsINR: true } }),
    ]);

    return Response.json({
      devices,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
      kpis: {
        totalDevices,
        activeDevices,
        unassignedDevices,
        totalMonthlySpendINR: monthlySpend._sum.monthlyPlanLimitINR ?? 0,
        flaggedAnomaliesCount,
        potentialSavingsINR: savings._sum.potentialSavingsINR ?? 0,
      },
    });
  } catch (error) {
    return internalErrorResponse(error, "GET /api/devices");
  }
}

export async function POST(request: Request) {
  const body = await readJsonObject(request);
  if (!body) {
    return errorResponse("Request body must be a valid JSON object", 400);
  }

  if (
    !isNonEmptyString(body.imei) ||
    !isNonEmptyString(body.deviceModel) ||
    !isNonEmptyString(body.department) ||
    !isNonEmptyString(body.phoneNumber)
  ) {
    return errorResponse("imei, deviceModel, department, and phoneNumber are required", 400);
  }
  if (!isCarrier(body.carrier)) {
    return errorResponse("Invalid carrier", 400);
  }
  if (
    typeof body.monthlyPlanLimitINR !== "number" ||
    !Number.isInteger(body.monthlyPlanLimitINR) ||
    body.monthlyPlanLimitINR < 0 ||
    typeof body.monthlyDataCapGB !== "number" ||
    !Number.isInteger(body.monthlyDataCapGB) ||
    body.monthlyDataCapGB < 0
  ) {
    return errorResponse("monthlyPlanLimitINR and monthlyDataCapGB must be non-negative integers", 400);
  }
  if (body.status !== undefined && !isDeviceStatus(body.status)) {
    return errorResponse("Invalid device status", 400);
  }
  if (
    body.employeeName !== undefined &&
    body.employeeName !== null &&
    typeof body.employeeName !== "string"
  ) {
    return errorResponse("employeeName must be a string or null", 400);
  }
  if (
    body.employeeEmail !== undefined &&
    body.employeeEmail !== null &&
    typeof body.employeeEmail !== "string"
  ) {
    return errorResponse("employeeEmail must be a string or null", 400);
  }

  try {
    const device = await prisma.device.create({
      data: {
        imei: body.imei,
        deviceModel: body.deviceModel,
        employeeName: body.employeeName,
        employeeEmail: body.employeeEmail,
        department: body.department,
        carrier: body.carrier,
        phoneNumber: body.phoneNumber,
        monthlyPlanLimitINR: body.monthlyPlanLimitINR,
        monthlyDataCapGB: body.monthlyDataCapGB,
        status: body.status,
      },
    });
    return Response.json(device, { status: 201 });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return errorResponse("A device with this IMEI or phone number already exists", 400);
    }
    return internalErrorResponse(error, "POST /api/devices");
  }
}
