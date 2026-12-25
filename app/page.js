"use client";
import { useCallback, useEffect, useState } from "react";

export default function Home() {
  const [code, setCode] = useState("");
  const [input, setInput] = useState("");
  const [text, setText] = useState("");
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState("");
  const [tab, setTab] = useState("text");
  const [dragging, setDragging] = useState(false);

  const query = code ? `?code=${code}` : "";

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/items${query}`, { cache: "no-store" });
      const json = await res.json();
      setItems(json.items || []);
    } catch {
      setStatus("Cannot reach the server");
    }
  }, [query]);

  // a ?code=ABC123 link opens that private room
  useEffect(() => {
    const c = new URLSearchParams(window.location.search).get("code");
    if (c && /^[a-z0-9]{6,12}$/i.test(c)) setCode(c.toUpperCase());
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(load, 3000);
    return () => clearInterval(timer);
  }, [load]);

  function join(value) {
    setItems([]);
    setCode(value);
    window.history.replaceState(null, "", value ? `?code=${value}` : "/");
  }

  function newCode() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const random = crypto.getRandomValues(new Uint8Array(8));
    join([...random].map((n) => chars[n % chars.length]).join(""));
  }

  async function send(field, value) {
    const body = new FormData();
    body.append(field, value);
    setStatus("Sending...");
    try {
      const res = await fetch(`/api/items${query}`, { method: "POST", body });
      const json = await res.json().catch(() => ({}));
      setStatus(res.ok ? "Shared" : json.error || "Upload failed");
      if (res.ok && field === "text") setText("");
      load();
    } catch {
      setStatus("Upload failed");
    }
  }

  async function sendFiles(files) {
    for (const file of files) {
      if (file.size > 4 * 1024 * 1024) setStatus(`${file.name} is over 4 MB`);
      else await send("file", file);
    }
  }

  async function copy(value) {
    try {
      await navigator.clipboard.writeText(value);
      setStatus("Copied");
    } catch {
      setStatus("Select the text and copy it manually");
    }
  }

  async function remove(id) {
    await fetch(`/api/items/${id}${query}`, { method: "DELETE" });
    load();
  }

  return (
    <main>
      <header>
        <div className="logo" aria-hidden="true">↗</div>
        <div>
          <h1>AirShare</h1>
          <p className="muted">Send text and files between your devices</p>
        </div>
      </header>

      <div className="badge">
        <span className="dot" />
        {code ? <span>Private room <strong>{code}</strong></span> : <span>Visible to everyone on your Wi-Fi</span>}
        {code && <button className="link" onClick={() => copy(window.location.href)}>Copy link</button>}
      </div>

      <section className="card">
        <div className="tabs">
          <button className={tab === "text" ? "active" : ""} onClick={() => setTab("text")}>Text</button>
          <button className={tab === "file" ? "active" : ""} onClick={() => setTab("file")}>Files</button>
        </div>

        {tab === "text" ? (
          <>
            <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Type or paste text or a link..." />
            <button className="primary full" disabled={!text.trim()} onClick={() => send("text", text)}>Share text</button>
          </>
        ) : (
          <label
            className={dragging ? "drop over" : "drop"}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => { e.preventDefault(); setDragging(false); sendFiles([...e.dataTransfer.files]); }}
          >
            <span className="drop-icon" aria-hidden="true">⬆</span>
            <strong>Choose files or drop them here</strong>
            <span className="muted">Up to 4 MB each</span>
            <input type="file" multiple className="hidden-input"
              onChange={(e) => { sendFiles([...e.target.files]); e.target.value = ""; }} />
          </label>
        )}
        <p className="status" role="status">{status}</p>
      </section>

      <h2>Shared items <span className="count">{items.length}</span></h2>
      {items.length === 0 && <div className="empty">Nothing shared yet. Your items will show here.</div>}
      {items.map((item) => (
        <article className="card item" key={item.id}>
          <div className="icon" aria-hidden="true">{item.type === "text" ? "📝" : "📄"}</div>
          <div className="body">
            {item.type === "text" ? <pre>{item.text}</pre> : <strong>{item.name}</strong>}
            <span className="muted">
              {Math.max(1, Math.round((new Date(item.expiresAt) - Date.now()) / 60000))} min left
              {item.type === "file" && ` · ${Math.ceil(item.size / 1024)} KB`}
            </span>
            <div className="row">
              {item.type === "text"
                ? <button className="primary" onClick={() => copy(item.text)}>Copy</button>
                : <a className="primary" href={`/api/items/${item.id}${query}`}>Download</a>}
              <button className="ghost danger" onClick={() => remove(item.id)}>Delete</button>
            </div>
          </div>
        </article>
      ))}

      <section className="card">
        <h3>Private room</h3>
        <p className="muted">Share across different networks with a code.</p>
        <div className="row">
          <input value={input} maxLength={12} placeholder="Enter code" aria-label="Room code"
            onChange={(e) => setInput(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))} />
          <button className="primary" disabled={input.length < 6} onClick={() => join(input)}>Join</button>
          <button className="ghost" onClick={newCode}>New room</button>
          {code && <button className="ghost" onClick={() => join("")}>Leave</button>}
        </div>
      </section>

      <footer className="muted">Items are deleted after 30 minutes</footer>
    </main>
  );
}