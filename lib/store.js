import { MongoClient, ObjectId, Binary } from "mongodb";

export const TTL_MS = 30 * 60 * 1000; // items live for 30 minutes
export const MAX_BYTES = 4 * 1024 * 1024; // 4 MB per file

const uri = process.env.MONGODB_URI;
const memory = (globalThis.memoryItems ??= new Map());

async function collection() {
  globalThis.mongo ??= (async () => {
    const client = await new MongoClient(uri).connect();
    const col = client.db("airshare").collection("items");
    await col.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
    await col.createIndex({ room: 1, createdAt: -1 });
    return col;
  })().catch((e) => {
    globalThis.mongo = undefined; // retry on the next request
    throw e;
  });
  return globalThis.mongo;
}

function sweep() {
  for (const [id, item] of memory) if (item.expiresAt <= new Date()) memory.delete(id);
}

export async function addItem(item) {
  const doc = { ...item, createdAt: new Date(), expiresAt: new Date(Date.now() + TTL_MS) };
  if (!uri) {
    sweep();
    memory.set(new ObjectId().toString(), doc);
    return;
  }
  if (doc.data) doc.data = new Binary(doc.data);
  await (await collection()).insertOne(doc);
}

export async function listItems(room) {
  let rows;
  if (!uri) {
    sweep();
    rows = [...memory].filter(([, i]) => i.room === room).map(([id, i]) => ({ id, ...i })).reverse();
  } else {
    rows = await (await collection())
      .find({ room, expiresAt: { $gt: new Date() } }, { projection: { data: 0 } })
      .sort({ createdAt: -1 })
      .limit(50)
      .toArray();
  }
  return rows.map((i) => ({
    id: String(i.id ?? i._id),
    type: i.type,
    text: i.text,
    name: i.name,
    size: i.size,
    expiresAt: i.expiresAt,
  }));
}

export async function getFile(id, room) {
  if (!uri) {
    sweep();
    const i = memory.get(id);
    return i && i.room === room && i.type === "file" ? i : null;
  }
  if (!ObjectId.isValid(id)) return null;
  const i = await (await collection()).findOne({
    _id: new ObjectId(id), room, type: "file", expiresAt: { $gt: new Date() },
  });
  return i && { ...i, data: i.data.buffer };
}

export async function deleteItem(id, room) {
  if (!uri) {
    if (memory.get(id)?.room === room) memory.delete(id);
    return;
  }
  if (ObjectId.isValid(id)) await (await collection()).deleteOne({ _id: new ObjectId(id), room });
}
