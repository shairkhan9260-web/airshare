import { createHash } from "crypto";

// A room is either a code typed by the user, or the network's public IP (hashed).
export function getRoom(request) {
  const code = new URL(request.url).searchParams.get("code");
  if (code) {
    const clean = code.toUpperCase();
    return /^[A-Z0-9]{6,12}$/.test(clean) ? `code:${clean}` : null;
  }

  let ip = (request.headers.get("x-forwarded-for") || "").split(",")[0].trim().replace(/^::ffff:/, "");
  const isLocal = !ip || ip === "::1" || /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip);
  if (isLocal) ip = "local";
  else if (ip.includes(":")) {
    // IPv6: every device has its own address, so group by the /64 network prefix
    const [head, tail = ""] = ip.split("::");
    const h = head ? head.split(":") : [];
    const t = tail ? tail.split(":") : [];
    ip = [...h, ...Array(Math.max(0, 8 - h.length - t.length)).fill("0"), ...t].slice(0, 4).join(":");
  }
  return "net:" + createHash("sha256").update(ip).digest("hex");
}
