import { getFile, deleteItem } from "@/lib/store";
import { getRoom } from "@/lib/room";

export const dynamic = "force-dynamic";

export async function GET(request, { params }) {
  const { id } = await params;
  const room = getRoom(request);
  const file = room && (await getFile(id, room));
  if (!file) return new Response("Not found or expired", { status: 404 });
  return new Response(file.data, {
    headers: {
      // always download, never run in the browser
      "Content-Type": "application/octet-stream",
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(file.name)}`,
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function DELETE(request, { params }) {
  const { id } = await params;
  const room = getRoom(request);
  if (room) await deleteItem(id, room);
  return Response.json({ ok: true });
}
