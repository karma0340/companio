import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export async function writeAdminAuditLog(params: {
  adminEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  details?: Record<string, unknown>;
}): Promise<void> {
  try {
    await prisma.adminAuditLog.create({
      data: {
        adminEmail: params.adminEmail,
        action: params.action,
        targetType: params.targetType,
        targetId: params.targetId,
        details: params.details ? (params.details as Prisma.InputJsonValue) : undefined,
      },
    });
  } catch (err) {
    console.warn("[ADMIN AUDIT LOG WARN]:", (err as Error).message);
  }
}
