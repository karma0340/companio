import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { TicketStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/admin/auth";
import { writeAdminAuditLog } from "@/lib/admin/audit";

const VALID_TICKET_STATUSES = new Set<TicketStatus>(["OPEN", "IN_PROGRESS", "RESOLVED"]);

export async function PATCH(
  request: NextRequest,
  context: { params: { id: string } }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const ticketId = context.params.id;
  try {
    const body = await request.json();
    const status = String(body.status || "").toUpperCase() as TicketStatus;

    if (!VALID_TICKET_STATUSES.has(status)) {
      return NextResponse.json(
        { success: false, error: "Invalid ticket status." },
        { status: 400 }
      );
    }

    const updated = await prisma.grievanceTicket.update({
      where: { id: ticketId },
      data: { status },
    });

    await writeAdminAuditLog({
      adminEmail: auth.session.email,
      action: "GRIEVANCE_TICKET_UPDATED",
      targetType: "GrievanceTicket",
      targetId: ticketId,
      details: { status },
    });

    revalidatePath("/admin");
    revalidatePath("/admin/safety");

    return NextResponse.json({ success: true, ticket: updated });
  } catch (err) {
    console.error("[ADMIN_TICKET_PATCH_ERROR]", err);
    return NextResponse.json(
      { success: false, error: "Failed to update grievance ticket." },
      { status: 500 }
    );
  }
}
