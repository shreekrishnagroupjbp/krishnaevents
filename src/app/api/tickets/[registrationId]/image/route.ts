import { NextRequest, NextResponse } from "next/server";
import { loadRegistrationForServer } from "@/lib/firebase/registration-loader";
import { generateTicketPngBuffer } from "@/lib/server-ticket-image";

export const runtime = "nodejs";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ registrationId: string }> }
) {
  try {
    const { registrationId } = await context.params;
    const reg = await loadRegistrationForServer(registrationId);

    if (!reg) {
      return NextResponse.json({ error: "Registration not found." }, { status: 404 });
    }

    if (reg.status !== "approved") {
      return NextResponse.json(
        { error: "Entry pass image is only available after approval." },
        { status: 403 }
      );
    }

    const png = await generateTicketPngBuffer(reg);
    const isDownload = req.nextUrl.searchParams.get("download") === "1";
    const filename = `Krishna-Events-Pass-${reg.id}.png`;

    return new NextResponse(new Uint8Array(png), {
      status: 200,
      headers: {
        "Content-Type": "image/png",
        "Content-Disposition": `${isDownload ? "attachment" : "inline"}; filename="${filename}"`,
        "Cache-Control": "private, max-age=300",
      },
    });
  } catch (err) {
    console.error("Ticket image generation failed:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to generate ticket image" },
      { status: 500 }
    );
  }
}
