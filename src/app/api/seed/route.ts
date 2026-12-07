import {
  AuditStatus,
  Carrier,
  DeviceStatus,
  Prisma,
  TicketStatus,
  TicketType,
} from "@prisma/client";
import { errorResponse, internalErrorResponse } from "@/lib/api-response";
import { prisma } from "@/lib/prisma";

const devices: Prisma.DeviceCreateManyInput[] = [
  { imei: "356938035643809", deviceModel: "iPhone 15", employeeName: "Aarav Sharma", employeeEmail: "aarav.sharma@telecompulse.example", department: "Engineering", carrier: Carrier.Jio_Business, phoneNumber: "+91-90000-00001", monthlyPlanLimitINR: 2200, monthlyDataCapGB: 50 },
  { imei: "356938035643817", deviceModel: "Samsung Galaxy S24", employeeName: "Ananya Iyer", employeeEmail: "ananya.iyer@telecompulse.example", department: "Finance", carrier: Carrier.Airtel_Corporate, phoneNumber: "+91-90000-00002", monthlyPlanLimitINR: 1800, monthlyDataCapGB: 40 },
  { imei: "356938035643825", deviceModel: "OnePlus 12", employeeName: "Rohan Mehta", employeeEmail: "rohan.mehta@telecompulse.example", department: "Sales", carrier: Carrier.Vi_Enterprise, phoneNumber: "+91-90000-00003", monthlyPlanLimitINR: 2500, monthlyDataCapGB: 60 },
  { imei: "356938035643833", deviceModel: "iPhone 14", employeeName: "Diya Kapoor", employeeEmail: "diya.kapoor@telecompulse.example", department: "Human Resources", carrier: Carrier.Jio_Business, phoneNumber: "+91-90000-00004", monthlyPlanLimitINR: 2000, monthlyDataCapGB: 50 },
  { imei: "356938035643841", deviceModel: "Google Pixel 8", employeeName: "Kabir Rao", employeeEmail: "kabir.rao@telecompulse.example", department: "Operations", carrier: Carrier.Airtel_Corporate, phoneNumber: "+91-90000-00005", monthlyPlanLimitINR: 2300, monthlyDataCapGB: 50 },
  { imei: "356938035643858", deviceModel: "Samsung Galaxy A55", employeeName: "Meera Nair", employeeEmail: "meera.nair@telecompulse.example", department: "Customer Success", carrier: Carrier.Vi_Enterprise, phoneNumber: "+91-90000-00006", monthlyPlanLimitINR: 1600, monthlyDataCapGB: 35 },
  { imei: "356938035643866", deviceModel: "iPhone 15 Pro", employeeName: "Arjun Desai", employeeEmail: "arjun.desai@telecompulse.example", department: "Legal", carrier: Carrier.Jio_Business, phoneNumber: "+91-90000-00007", monthlyPlanLimitINR: 3000, monthlyDataCapGB: 75 },
  { imei: "356938035643874", deviceModel: "OnePlus 12R", employeeName: "Isha Kulkarni", employeeEmail: "isha.kulkarni@telecompulse.example", department: "Procurement", carrier: Carrier.Airtel_Corporate, phoneNumber: "+91-90000-00008", monthlyPlanLimitINR: 1900, monthlyDataCapGB: 45 },
  { imei: "356938035643882", deviceModel: "Samsung Galaxy S23", employeeName: "Vivaan Shah", employeeEmail: "vivaan.shah@telecompulse.example", department: "IT", carrier: Carrier.Vi_Enterprise, phoneNumber: "+91-90000-00009", monthlyPlanLimitINR: 2100, monthlyDataCapGB: 50 },
  { imei: "356938035643890", deviceModel: "iPhone 13", employeeName: "Saanvi Menon", employeeEmail: "saanvi.menon@telecompulse.example", department: "Marketing", carrier: Carrier.Jio_Business, phoneNumber: "+91-90000-00010", monthlyPlanLimitINR: 1750, monthlyDataCapGB: 40 },
  { imei: "356938035643908", deviceModel: "Google Pixel 8 Pro", employeeName: "Aditya Bose", employeeEmail: "aditya.bose@telecompulse.example", department: "Security", carrier: Carrier.Airtel_Corporate, phoneNumber: "+91-90000-00011", monthlyPlanLimitINR: 2800, monthlyDataCapGB: 70 },
  { imei: "356938035643916", deviceModel: "Samsung Galaxy A35", employeeName: "Tara Reddy", employeeEmail: "tara.reddy@telecompulse.example", department: "Data Analytics", carrier: Carrier.Vi_Enterprise, phoneNumber: "+91-90000-00012", monthlyPlanLimitINR: 1650, monthlyDataCapGB: 35 },
  { imei: "356938035643924", deviceModel: "iPhone 15", employeeName: "Neil Chatterjee", employeeEmail: "neil.chatterjee@telecompulse.example", department: "Engineering", carrier: Carrier.Jio_Business, phoneNumber: "+91-90000-00013", monthlyPlanLimitINR: 2200, monthlyDataCapGB: 50 },
  { imei: "356938035643932", deviceModel: "OnePlus Nord 4", employeeName: "Priya Srinivasan", employeeEmail: "priya.srinivasan@telecompulse.example", department: "Finance", carrier: Carrier.Airtel_Corporate, phoneNumber: "+91-90000-00014", monthlyPlanLimitINR: 1550, monthlyDataCapGB: 35 },
  { imei: "356938035643940", deviceModel: "Samsung Galaxy S24+", employeeName: "Karan Malhotra", employeeEmail: "karan.malhotra@telecompulse.example", department: "Sales", carrier: Carrier.Vi_Enterprise, phoneNumber: "+91-90000-00015", monthlyPlanLimitINR: 2600, monthlyDataCapGB: 60 },
  { imei: "356938035643957", deviceModel: "iPhone 14 Pro", employeeName: "Aditi Verma", employeeEmail: "aditi.verma@telecompulse.example", department: "Human Resources", carrier: Carrier.Jio_Business, phoneNumber: "+91-90000-00016", monthlyPlanLimitINR: 2400, monthlyDataCapGB: 55 },
  { imei: "356938035643965", deviceModel: "Google Pixel 7a", employeeName: "Reyansh Patil", employeeEmail: "reyansh.patil@telecompulse.example", department: "Operations", carrier: Carrier.Airtel_Corporate, phoneNumber: "+91-90000-00017", monthlyPlanLimitINR: 1700, monthlyDataCapGB: 40 },
  { imei: "356938035643973", deviceModel: "Samsung Galaxy A54", employeeName: "Myra Joshi", employeeEmail: "myra.joshi@telecompulse.example", department: "Customer Success", carrier: Carrier.Vi_Enterprise, phoneNumber: "+91-90000-00018", monthlyPlanLimitINR: 1600, monthlyDataCapGB: 35 },
  { imei: "356938035643981", deviceModel: "iPhone 15 Pro Max", employeeName: "Atharv Gupta", employeeEmail: "atharv.gupta@telecompulse.example", department: "Legal", carrier: Carrier.Jio_Business, phoneNumber: "+91-90000-00019", monthlyPlanLimitINR: 3200, monthlyDataCapGB: 80 },
  { imei: "356938035643999", deviceModel: "OnePlus 11", employeeName: "Nisha Bhat", employeeEmail: "nisha.bhat@telecompulse.example", department: "Procurement", carrier: Carrier.Airtel_Corporate, phoneNumber: "+91-90000-00020", monthlyPlanLimitINR: 2000, monthlyDataCapGB: 45 },
  { imei: "356938035644039", deviceModel: "OnePlus Nord CE 3", employeeName: null, employeeEmail: null, department: "Engineering", carrier: Carrier.Vi_Enterprise, phoneNumber: "+91-90000-00021", monthlyPlanLimitINR: 1400, monthlyDataCapGB: 25, status: DeviceStatus.Unassigned },
  { imei: "356938035644047", deviceModel: "Samsung Galaxy A14", employeeName: null, employeeEmail: null, department: "Finance", carrier: Carrier.Jio_Business, phoneNumber: "+91-90000-00022", monthlyPlanLimitINR: 1200, monthlyDataCapGB: 25, status: DeviceStatus.Unassigned },
  { imei: "356938035644054", deviceModel: "iPhone 11", employeeName: null, employeeEmail: null, department: "Sales", carrier: Carrier.Airtel_Corporate, phoneNumber: "+91-90000-00023", monthlyPlanLimitINR: 1300, monthlyDataCapGB: 25, status: DeviceStatus.Unassigned },
  { imei: "356938035644062", deviceModel: "Samsung Galaxy S21", employeeName: null, employeeEmail: null, department: "Operations", carrier: Carrier.Vi_Enterprise, phoneNumber: "+91-90000-00024", monthlyPlanLimitINR: 1350, monthlyDataCapGB: 25, status: DeviceStatus.Terminated },
  { imei: "356938035644070", deviceModel: "iPhone SE", employeeName: null, employeeEmail: null, department: "Customer Success", carrier: Carrier.Jio_Business, phoneNumber: "+91-90000-00025", monthlyPlanLimitINR: 1100, monthlyDataCapGB: 20, status: DeviceStatus.Terminated },
];

type InvoiceSeed = {
  deviceIndex: number;
  billedAmountINR: number;
  dataUsedGB: number;
  roamingChargesINR: number;
};

const invoiceSeeds: InvoiceSeed[] = [
  ...Array.from({ length: 16 }, (_, index) => ({
    deviceIndex: index,
    billedAmountINR: devices[index].monthlyPlanLimitINR - 150 + (index % 3) * 50,
    dataUsedGB: devices[index].monthlyDataCapGB - 8 + (index % 4),
    roamingChargesINR: 0,
  })),
  { deviceIndex: 16, billedAmountINR: 2100, dataUsedGB: 55, roamingChargesINR: 300 },
  { deviceIndex: 17, billedAmountINR: 1600, dataUsedGB: 52, roamingChargesINR: 700 },
  { deviceIndex: 18, billedAmountINR: 3900, dataUsedGB: 92, roamingChargesINR: 700 },
  { deviceIndex: 19, billedAmountINR: 2850, dataUsedGB: 49, roamingChargesINR: 850 },
  { deviceIndex: 20, billedAmountINR: 1400, dataUsedGB: 4, roamingChargesINR: 0 },
  { deviceIndex: 21, billedAmountINR: 1350, dataUsedGB: 3, roamingChargesINR: 0 },
  { deviceIndex: 22, billedAmountINR: 1250, dataUsedGB: 2, roamingChargesINR: 0 },
  { deviceIndex: 23, billedAmountINR: 1200, dataUsedGB: 2, roamingChargesINR: 0 },
  { deviceIndex: 24, billedAmountINR: 1100, dataUsedGB: 1, roamingChargesINR: 0 },
];

const ticketSeeds = [
  { deviceIndex: 2, ticketCode: "TKT-1042", employeeName: "Rohan Mehta", type: TicketType.Plan_Upgrade, description: "Requesting a higher monthly data allowance for regional client travel.", status: TicketStatus.Open },
  { deviceIndex: 6, ticketCode: "TKT-1043", employeeName: "Arjun Desai", type: TicketType.International_Roaming, description: "Enable an international roaming pack for a customer visit to Singapore.", status: TicketStatus.Approved },
  { deviceIndex: 10, ticketCode: "TKT-1044", employeeName: "Aditya Bose", type: TicketType.Device_Repair, description: "Device camera is damaged and requires inspection by the service center.", status: TicketStatus.Open },
  { deviceIndex: 14, ticketCode: "TKT-1045", employeeName: "Karan Malhotra", type: TicketType.Billing_Dispute, description: "Please review an unexpected charge on the latest carrier statement.", status: TicketStatus.Resolved },
];

export async function POST() {
  if (process.env.NODE_ENV === "production") {
    return errorResponse("Seeding is disabled in production", 404);
  }

  try {
    const seededCounts = await prisma.$transaction(async (transaction) => {
      await transaction.ticket.deleteMany();
      await transaction.invoice.deleteMany();
      await transaction.device.deleteMany();

      await transaction.device.createMany({ data: devices });

      const createdDevices = await transaction.device.findMany({
        select: { id: true, phoneNumber: true },
      });
      const devicesByPhone = new Map(
        createdDevices.map((device) => [device.phoneNumber, device]),
      );

      const invoiceRows: Prisma.InvoiceCreateManyInput[] = invoiceSeeds.map(
        (invoice) => {
          const deviceSeed = devices[invoice.deviceIndex];
          const device = devicesByPhone.get(deviceSeed.phoneNumber);
          if (!device) {
            throw new Error(`Seed device not found for ${deviceSeed.phoneNumber}`);
          }

          return {
            billingMonth: "2026-11",
            deviceId: device.id,
            phoneNumber: deviceSeed.phoneNumber,
            carrier: deviceSeed.carrier,
            billedAmountINR: invoice.billedAmountINR,
            dataUsedGB: invoice.dataUsedGB,
            roamingChargesINR: invoice.roamingChargesINR,
            auditStatus: AuditStatus.Normal,
            auditNotes: "Pending audit",
            potentialSavingsINR: 0,
          };
        },
      );
      await transaction.invoice.createMany({ data: invoiceRows });

      const ticketRows: Prisma.TicketCreateManyInput[] = ticketSeeds.map(
        (ticket) => {
          const deviceSeed = devices[ticket.deviceIndex];
          const device = devicesByPhone.get(deviceSeed.phoneNumber);
          if (!device) {
            throw new Error(`Seed device not found for ${deviceSeed.phoneNumber}`);
          }

          return {
            deviceId: device.id,
            ticketCode: ticket.ticketCode,
            employeeName: ticket.employeeName,
            type: ticket.type,
            description: ticket.description,
            status: ticket.status,
          };
        },
      );
      await transaction.ticket.createMany({ data: ticketRows });

      return {
        devices: devices.length,
        invoices: invoiceRows.length,
        tickets: ticketRows.length,
      };
    });

    return Response.json({ message: "Database seeded", counts: seededCounts });
  } catch (error) {
    return internalErrorResponse(error, "POST /api/seed");
  }
}
