import "dotenv/config";
import express from "express";
import path from "path";
import fs from "fs";
import os from "os";
import { fileURLToPath } from "url";
import crypto from "crypto";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
interface MobileCamSession {
  id: string;
  createdAt: number;
  phoneConnected: boolean;
  photoCounter: number;
  latestPhotoDataUrl: string | null;
  listeners: Set<express.Response>;
}

const MOBILE_SESSION_TTL_MS = 15 * 60 * 1000;
const mobileCamSessions = new Map<string, MobileCamSession>();

function generateSessionCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.randomBytes(6);
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += alphabet[bytes[i] % alphabet.length];
  }
  return code;
}

function cleanupExpiredMobileSessions() {
  const now = Date.now();
  for (const [id, sess] of mobileCamSessions.entries()) {
    if (now - sess.createdAt > MOBILE_SESSION_TTL_MS) {
      for (const listener of sess.listeners) {
        try {
          listener.end();
        } catch {
          // Ignore closed streams
        }
      }
      mobileCamSessions.delete(id);
    }
  }
  while (mobileCamSessions.size > 100) {
    const oldestKey = mobileCamSessions.keys().next().value;
    if (!oldestKey) break;
    mobileCamSessions.delete(oldestKey);
  }
}

function validateSessionId(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const cleaned = raw.trim().toUpperCase();
  return /^[A-Z0-9]{6,12}$/.test(cleaned) ? cleaned : null;
}

interface LanUrlCandidate {
  interfaceName: string;
  address: string;
  url: string;
  isLikelyVirtual: boolean;
}

function getLanUrlCandidates(port: number): LanUrlCandidate[] {
  const ifaces = os.networkInterfaces();
  const candidates: LanUrlCandidate[] = [];
  const virtualPattern =
    /docker|veth|br-|wsl|hyper-v|vethernet|virtualbox|vbox|vmware|vmnet|loopback|tailscale|zerotier|hamachi|tun|tap/i;

  for (const [name, addrs] of Object.entries(ifaces)) {
    if (!addrs) continue;
    for (const info of addrs) {
      if (info.family !== "IPv4" || info.internal) continue;
      if (info.address.startsWith("169.254.")) continue; // APIPA link-local
      const isVirtual =
        virtualPattern.test(name) ||
        info.address.startsWith("172.17.") ||
        info.address.startsWith("192.168.56.");
      candidates.push({
        interfaceName: name,
        address: info.address,
        url: `http://${info.address}:${port}`,
        isLikelyVirtual: isVirtual,
      });
    }
  }

  // Prioritize physical Wi-Fi / Ethernet 192.168.* and 10.* over virtual adapters
  candidates.sort((a, b) => {
    if (a.isLikelyVirtual !== b.isLikelyVirtual) {
      return a.isLikelyVirtual ? 1 : -1;
    }
    const wifiBoost = (s: LanUrlCandidate) =>
      (/wi-fi|wifi|wlan|en0|wlp/i.test(s.interfaceName) ? 2 : 0) +
      (s.address.startsWith("192.168.") ? 1 : 0);
    return wifiBoost(b) - wifiBoost(a);
  });

  return candidates;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "14mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({
      ok: true,
      service: "LeafLens web server",
      predictionBackend: "local Python FastAPI",
    });
  });

  app.use("/api/mobile-cam", (req, res, next) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,DELETE,OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    if (req.method === "OPTIONS") {
      return res.sendStatus(204);
    }
    next();
  });

  app.get("/api/mobile-cam/network-info", (req, res) => {
    const activePort = req.socket?.localPort || PORT;
    const candidates = getLanUrlCandidates(activePort);
    const primaryLanUrl = candidates[0]?.url || null;
    res.json({
      ok: true,
      port: activePort,
      primaryLanUrl,
      candidates,
    });
  });

  // Mobile Phone Camera QR Bridge (ephemeral in-memory only; never written to disk)
  app.post("/api/mobile-cam/session", (_req, res) => {
    cleanupExpiredMobileSessions();
    let sessionId = generateSessionCode();
    while (mobileCamSessions.has(sessionId)) {
      sessionId = generateSessionCode();
    }
    mobileCamSessions.set(sessionId, {
      id: sessionId,
      createdAt: Date.now(),
      phoneConnected: false,
      photoCounter: 0,
      latestPhotoDataUrl: null,
      listeners: new Set(),
    });
    res.json({ ok: true, sessionId });
  });

  app.get("/api/mobile-cam/session/:id", (req, res) => {
    cleanupExpiredMobileSessions();
    const id = validateSessionId(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid camera session code." });
    const sess = mobileCamSessions.get(id);
    if (!sess) return res.status(404).json({ error: "Camera session expired or not found." });

    const since = Number(req.query.since || 0);
    const hasNewPhoto = Boolean(sess.latestPhotoDataUrl && sess.photoCounter > since);
    res.json({
      ok: true,
      sessionId: sess.id,
      phoneConnected: sess.phoneConnected,
      photoCounter: sess.photoCounter,
      latestPhotoDataUrl: hasNewPhoto ? sess.latestPhotoDataUrl : null,
    });
  });

  app.get("/api/mobile-cam/session/:id/events", (req, res) => {
    cleanupExpiredMobileSessions();
    const id = validateSessionId(req.params.id);
    if (!id) return res.status(400).end();
    const sess = mobileCamSessions.get(id);
    if (!sess) return res.status(404).end();

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();

    sess.listeners.add(res);
    res.write(
      `data: ${JSON.stringify({
        type: "init",
        phoneConnected: sess.phoneConnected,
        photoCounter: sess.photoCounter,
      })}\n\n`
    );

    const ping = setInterval(() => {
      try {
        res.write(": ping\n\n");
      } catch {
        clearInterval(ping);
      }
    }, 20000);

    req.on("close", () => {
      clearInterval(ping);
      sess.listeners.delete(res);
    });
  });

  app.post("/api/mobile-cam/session/:id/connect", (req, res) => {
    cleanupExpiredMobileSessions();
    const id = validateSessionId(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid camera session code." });
    const sess = mobileCamSessions.get(id);
    if (!sess) return res.status(404).json({ error: "Session expired. Scan a fresh QR code." });

    sess.phoneConnected = true;
    const payload = `data: ${JSON.stringify({ type: "connected", phoneConnected: true })}\n\n`;
    for (const listener of sess.listeners) {
      try {
        listener.write(payload);
      } catch {
        sess.listeners.delete(listener);
      }
    }
    res.json({ ok: true, sessionId: sess.id });
  });

  app.post("/api/mobile-cam/session/:id/photo", (req, res) => {
    cleanupExpiredMobileSessions();
    const id = validateSessionId(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid camera session code." });
    const sess = mobileCamSessions.get(id);
    if (!sess) return res.status(404).json({ error: "Session expired. Please scan a new QR code on your computer." });

    const imageDataUrl = typeof req.body?.imageDataUrl === "string" ? req.body.imageDataUrl : "";
    if (
      !/^data:image\/[a-z0-9.+-]+;base64,[A-Za-z0-9+/=]+$/i.test(imageDataUrl) ||
      imageDataUrl.length > 10_000_000
    ) {
      return res.status(400).json({ error: "Please send a valid leaf image." });
    }

    sess.phoneConnected = true;
    sess.photoCounter += 1;
    sess.latestPhotoDataUrl = imageDataUrl;

    const payload = `data: ${JSON.stringify({
      type: "photo",
      photoCounter: sess.photoCounter,
      imageDataUrl,
    })}\n\n`;
    for (const listener of sess.listeners) {
      try {
        listener.write(payload);
      } catch {
        sess.listeners.delete(listener);
      }
    }

    res.json({ ok: true, photoCounter: sess.photoCounter });
  });

  app.delete("/api/mobile-cam/session/:id", (req, res) => {
    const id = validateSessionId(req.params.id);
    if (id && mobileCamSessions.has(id)) {
      const sess = mobileCamSessions.get(id)!;
      for (const listener of sess.listeners) {
        try {
          listener.end();
        } catch {
          // Ignore
        }
      }
      mobileCamSessions.delete(id);
    }
    res.json({ ok: true });
  });

  // Prediction requests are sent directly from the browser to the local Python FastAPI service.

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true, allowedHosts: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("/{*path}", (_req, res) => {
      const indexFile = path.join(distDir, "index.html");
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send("Build artifacts not found.");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`LeafLens server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
