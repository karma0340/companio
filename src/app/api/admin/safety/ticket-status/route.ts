import { NextResponse } from "next/server";
import { verifyAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const { authorized, user } = await verifyAdminSession();
    if (!authorized || !user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { ticketId, status, notes } = body;

    if (!ticketId || !status) {
      return NextResponse.json({ success: false, error: "Ticket ID and status are required." }, { status: 400 });
    }

    const validStatuses = ["OPEN", "IN_PROGRESS", "RESOLVED"];
    if (!validStatuses.includes(status)) {
      return NextResponse.json({ success: false, error: "Invalid ticket status." }, { status: 400 });
    }

    const ticket = await prisma.grievanceTicket.findUnique({
      where: { id: ticketId },
      include: { user: true },
    });

    if (!ticket) {
      return NextResponse.json({ success: false, error: "Support ticket not found." }, { status: 404 });
    }

    const updated = await prisma.grievanceTicket.update({
      where: { id: ticketId },
      data: { status },
    });

    // Record Admin Audit Log
    try {
      const adminProfile = await prisma.adminProfile.findFirst({
        where: { isActive: true },
      });

      if (adminProfile) {
        await prisma.adminAuditLog.create({
          data: {
            adminProfileId: adminProfile.id,
            action: "GRIEVANCE_TICKET_STATUS_UPDATE",
            targetEntity: "GrievanceTicket",
            targetId: ticketId,
            details: {
              previousStatus: ticket.status,
              newStatus: status,
              subject: ticket.subject,
              userName: ticket.user?.name || "User",
              notes: notes || `Operator moved ticket to ${status}`,
            },
          },
        });
      }
    } catch (auditErr) {
      console.error("[AUDIT LOG ERROR]:", auditErr);
    }

    return NextResponse.json({
      success: true,
      message: `Support ticket #${ticketId.slice(0, 8)} status updated to ${status}.`,
      ticket: updated,
    });
  } catch (err: any) {
    console.error("[TICKET UPDATE ERROR]:", err);
    return NextResponse.json({ success: false, error: err.message || "Failed to update ticket status." }, { status: 500 });
  }
}
