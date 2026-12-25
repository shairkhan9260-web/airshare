import { addItem, listItems, MAX_BYTES } from "@/lib/store";
import { getRoom } from "@/lib/room";

export const dynamic = "force-dynamic";
const fail = (error, status = 400) => Response.json({ error }, { status });

export async function GET(request) {
  const room = getRoom(request);
  if (!room) return fail("Code must be 6-12 letters or numbers");
  return Response.json({ items: await listItems(room) });
}

export async function POST(request) {
  const room = getRoom(request);
  if (!room) return fail("Code must be 6-12 letters or numbers");
  if (Number(request.headers.get("content-length")) > MAX_BYTES + 100_000) return fail("Too large (max 4 MB)", 413);

  const form = await request.formData().catch(() => null);
  if (!form) return fail("Invalid request");
  const file = form.get("file");
  const text = form.get("text");

  if (file && typeof file !== "string") {
    if (file.size > MAX_BYTES) return fail("File too large (max 4 MB)", 413);
    const data = Buffer.from(await file.arrayBuffer());
    await addItem({ room, type: "file", name: file.name, size: file.size, data });
  } else if (typeof text === "string" && text.trim()) {
    if (text.length > 100_000) return fail("Text too long", 413);
    await addItem({ room, type: "text", text });
  } else {
    return fail("Nothing to share");
  }
  return Response.json({ ok: true });
}
