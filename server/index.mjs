import { createServer } from "node:http";
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { mkdirSync, readFileSync, existsSync, statSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";

const ROOT = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const PUBLIC = join(ROOT, "public");
const DATA_DIR = process.env.DATA_DIR || join(ROOT, "data");
const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.HOST || "0.0.0.0";
const PROXY_PORT = Number(process.env.TRANSLATE_PROXY_PORT || 8092);
const AI_SERVER_URL = (process.env.AI_SERVER_URL || "http://127.0.0.1:8090").replace(/\/$/, "");
const LOCALES = new Set(["ko", "en", "vi", "zh", "ja"]);
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

mkdirSync(DATA_DIR, { recursive: true });
const db = new DatabaseSync(join(DATA_DIR, "messenger.db"));
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    login_id TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    display_name TEXT NOT NULL,
    locale TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'member',
    status TEXT NOT NULL DEFAULT 'active',
    must_change_password INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS rooms (
    id TEXT PRIMARY KEY,
    kind TEXT NOT NULL,
    title TEXT,
    created_by TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS room_members (
    room_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    last_read_at TEXT,
    PRIMARY KEY (room_id, user_id)
  );
  CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY,
    room_id TEXT NOT NULL,
    sender_id TEXT NOT NULL,
    original_text TEXT NOT NULL,
    original_locale TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS translations (
    message_id TEXT NOT NULL,
    locale TEXT NOT NULL,
    text TEXT,
    status TEXT NOT NULL,
    PRIMARY KEY (message_id, locale)
  );
  CREATE TABLE IF NOT EXISTS receipts (
    message_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    read_at TEXT,
    PRIMARY KEY (message_id, user_id)
  );
`);

migrateUsers();

const live = new Map();
const RESET_PASSWORD = "12345678";
const typing = new Map();

function now() {
  return new Date().toISOString();
}

function id() {
  return randomBytes(12).toString("hex");
}

function hashPassword(password, salt = randomBytes(16).toString("hex")) {
  const hash = scryptSync(password, salt, 32).toString("hex");
  return `${salt}:${hash}`;
}

function checkPassword(password, stored) {
  const [salt, hash] = String(stored).split(":");
  if (!salt || !hash) return false;
  const next = scryptSync(password, salt, 32);
  const prev = Buffer.from(hash, "hex");
  return prev.length === next.length && timingSafeEqual(prev, next);
}

function json(res, status, body) {
  const data = JSON.stringify(body);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
  });
  res.end(data);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => {
      if (!chunks.length) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      } catch (error) {
        reject(error);
      }
    });
    req.on("error", reject);
  });
}

function columnNames(table) {
  return db.prepare(`PRAGMA table_info(${table})`).all().map((row) => row.name);
}

function migrateUsers() {
  const cols = new Set(columnNames("users"));
  if (!cols.has("role")) db.exec("ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'member'");
  if (!cols.has("status")) db.exec("ALTER TABLE users ADD COLUMN status TEXT NOT NULL DEFAULT 'active'");
  if (!cols.has("must_change_password")) db.exec("ALTER TABLE users ADD COLUMN must_change_password INTEGER NOT NULL DEFAULT 0");
}

function publicUser(row) {
  return {
    id: row.id,
    loginId: row.login_id,
    displayName: row.display_name,
    locale: row.locale,
    role: row.role || "member",
    status: row.status || "active",
    mustChangePassword: Boolean(row.must_change_password),
  };
}

function adminUser(row) {
  return {
    ...publicUser(row),
    createdAt: row.created_at,
  };
}

function userByToken(req, url) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : (url?.searchParams.get("token") || "");
  if (!token) return null;
  const session = db.prepare("SELECT user_id FROM sessions WHERE token = ?").get(token);
  if (!session) return null;
  return db.prepare("SELECT * FROM users WHERE id = ?").get(session.user_id) || null;
}

function requireUser(req, res, url) {
  const user = userByToken(req, url);
  if (!user) {
    json(res, 401, { error: "로그인이 필요합니다." });
    return null;
  }
  if ((user.status || "active") !== "active") {
    json(res, 403, { error: "사용할 수 없는 계정입니다." });
    return null;
  }
  const path = url.pathname;
  if (user.must_change_password && path !== "/api/me" && path !== "/api/password") {
    json(res, 403, { error: "비밀번호를 먼저 변경해 주세요." });
    return null;
  }
  return user;
}

function requireAdmin(user, res) {
  if (user.role !== "admin") {
    json(res, 403, { error: "관리자만 사용할 수 있습니다." });
    return false;
  }
  return true;
}

function roomMembers(roomId) {
  return db.prepare(`
    SELECT u.* FROM room_members m
    JOIN users u ON u.id = m.user_id
    WHERE m.room_id = ?
    ORDER BY u.display_name
  `).all(roomId);
}

function isMember(roomId, userId) {
  return Boolean(db.prepare("SELECT 1 FROM room_members WHERE room_id = ? AND user_id = ?").get(roomId, userId));
}

function roomTitle(room, viewerId) {
  if (room.kind === "group") return room.title || "그룹 대화";
  const other = roomMembers(room.id).find((member) => member.id !== viewerId);
  return other ? other.display_name : "나와의 대화";
}

function unreadCount(messageId, senderId) {
  const row = db.prepare(`
    SELECT COUNT(*) AS n FROM receipts
    WHERE message_id = ? AND user_id != ? AND read_at IS NULL
  `).get(messageId, senderId);
  return Number(row?.n || 0);
}

function presentMessage(row, viewer) {
  const translation = viewer.locale === row.original_locale
    ? null
    : db.prepare("SELECT * FROM translations WHERE message_id = ? AND locale = ?").get(row.id, viewer.locale);
  const sender = db.prepare("SELECT display_name FROM users WHERE id = ?").get(row.sender_id);
  const unread = unreadCount(row.id, row.sender_id);
  return {
    id: row.id,
    roomId: row.room_id,
    senderId: row.sender_id,
    senderName: sender?.display_name || "",
    originalText: row.original_text,
    originalLocale: row.original_locale,
    displayText: translation?.status === "succeeded" && translation.text ? translation.text : row.original_text,
    translated: Boolean(translation?.status === "succeeded" && translation.text),
    translationStatus: translation?.status || (viewer.locale === row.original_locale ? "original" : "pending"),
    createdAt: row.created_at,
    unreadCount: unread,
    read: unread === 0,
  };
}

function lastMessage(roomId, viewer) {
  const row = db.prepare("SELECT * FROM messages WHERE room_id = ? ORDER BY created_at DESC LIMIT 1").get(roomId);
  return row ? presentMessage(row, viewer) : null;
}

function roomUnread(roomId, userId) {
  const row = db.prepare(`
    SELECT COUNT(*) AS n FROM messages m
    JOIN receipts r ON r.message_id = m.id
    WHERE m.room_id = ? AND r.user_id = ? AND m.sender_id != ? AND r.read_at IS NULL
  `).get(roomId, userId, userId);
  return Number(row?.n || 0);
}

function presentRoom(room, viewer) {
  const members = roomMembers(room.id).map(publicUser);
  const last = lastMessage(room.id, viewer);
  return {
    id: room.id,
    kind: room.kind,
    title: roomTitle(room, viewer.id),
    members,
    lastMessage: last,
    unread: roomUnread(room.id, viewer.id),
    updatedAt: last?.createdAt || room.created_at,
  };
}

function emit(roomId, event) {
  const clients = live.get(roomId);
  if (!clients) return;
  const payload = `data: ${JSON.stringify(event)}\n\n`;
  for (const client of clients) {
    try {
      client.res.write(payload);
    } catch {
      clients.delete(client);
    }
  }
}

function markRoomRead(roomId, userId) {
  const stamp = now();
  const unread = db.prepare(`
    SELECT m.id FROM messages m
    JOIN receipts r ON r.message_id = m.id
    WHERE m.room_id = ? AND r.user_id = ? AND m.sender_id != ? AND r.read_at IS NULL
  `).all(roomId, userId, userId);
  const update = db.prepare("UPDATE receipts SET read_at = ? WHERE message_id = ? AND user_id = ?");
  for (const row of unread) update.run(stamp, row.id, userId);
  db.prepare("UPDATE room_members SET last_read_at = ? WHERE room_id = ? AND user_id = ?").run(stamp, roomId, userId);
  if (unread.length) emit(roomId, { type: "read", roomId, userId, messageIds: unread.map((row) => row.id) });
}

async function translateText(source, target, text) {
  if (source === target) return { text, status: "succeeded" };
  const response = await fetch(`${AI_SERVER_URL}/v1/translate`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ sourceLanguage: source, targetLanguage: target, text }),
  });
  if (!response.ok) throw new Error(`translate ${response.status}`);
  const body = await response.json();
  const translated = String(body.translatedText || "").trim();
  if (!translated) throw new Error("empty translation");
  return { text: translated, status: "succeeded", engine: body.engine, model: body.model };
}

async function fillTranslations(message) {
  const locales = [...new Set(roomMembers(message.room_id).map((member) => member.locale))]
    .filter((locale) => locale !== message.original_locale);
  for (const locale of locales) {
    db.prepare(`
      INSERT INTO translations (message_id, locale, text, status)
      VALUES (?, ?, NULL, 'pending')
      ON CONFLICT(message_id, locale) DO UPDATE SET status = 'pending'
    `).run(message.id, locale);
    try {
      const result = await translateText(message.original_locale, locale, message.original_text);
      db.prepare("UPDATE translations SET text = ?, status = 'succeeded' WHERE message_id = ? AND locale = ?")
        .run(result.text, message.id, locale);
    } catch {
      db.prepare("UPDATE translations SET status = 'failed' WHERE message_id = ? AND locale = ?")
        .run(message.id, locale);
    }
    emit(message.room_id, { type: "translation", roomId: message.room_id, messageId: message.id, locale });
  }
}

function seedIfEmpty() {
  const count = db.prepare("SELECT COUNT(*) AS n FROM users").get();
  if (Number(count.n) > 0) return;
  const stamp = now();
  const users = [
    ["kim", "demo1234", "김민수", "ko"],
    ["lan", "demo1234", "Lan Nguyen", "vi"],
    ["john", "demo1234", "John Smith", "en"],
  ];
  const insert = db.prepare("INSERT INTO users (id, login_id, password_hash, display_name, locale, role, status, must_change_password, created_at) VALUES (?, ?, ?, ?, ?, 'member', 'active', 0, ?)");
  for (const [loginId, password, displayName, locale] of users) {
    insert.run(id(), loginId, hashPassword(password), displayName, locale, stamp);
  }
}

function ensureAdmin() {
  const existing = db.prepare("SELECT * FROM users WHERE login_id = ?").get("yhbang");
  if (!existing) {
    db.prepare("INSERT INTO users (id, login_id, password_hash, display_name, locale, role, status, must_change_password, created_at) VALUES (?, ?, ?, ?, ?, 'admin', 'active', 0, ?)")
      .run(id(), "yhbang", hashPassword("test1324##"), "관리자", "ko", now());
    return;
  }
  db.prepare("UPDATE users SET role = 'admin', status = 'active' WHERE login_id = ?").run("yhbang");
}

function serveStatic(req, res, url) {
  let path = decodeURIComponent(url.pathname);
  if (path === "/") path = "/index.html";
  const file = normalize(join(PUBLIC, path));
  if (!file.startsWith(PUBLIC) || !existsSync(file) || !statSync(file).isFile()) return false;
  res.writeHead(200, {
    "content-type": MIME[extname(file)] || "application/octet-stream",
    "cache-control": "no-store",
  });
  res.end(readFileSync(file));
  return true;
}

async function handleApi(req, res, url) {
  if (req.method === "GET" && url.pathname === "/api/health") {
    let translation = "error";
    try {
      const health = await fetch(`${AI_SERVER_URL}/health`);
      translation = health.ok ? "ok" : "error";
    } catch {
      translation = "error";
    }
    json(res, 200, { status: "ok", translation, aiServerUrl: AI_SERVER_URL });
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/register") {
    const body = await readBody(req);
    const loginId = String(body.loginId || "").trim().toLowerCase();
    const password = String(body.password || "");
    const displayName = String(body.displayName || "").trim();
    const locale = LOCALES.has(body.locale) ? body.locale : "ko";
    if (!/^[a-z0-9._-]{3,32}$/.test(loginId) || password.length < 4 || displayName.length < 1) {
      json(res, 400, { error: "아이디, 이름, 비밀번호를 확인해 주세요." });
      return;
    }
    if (db.prepare("SELECT 1 FROM users WHERE login_id = ?").get(loginId)) {
      json(res, 409, { error: "이미 있는 아이디입니다." });
      return;
    }
    const userId = id();
    db.prepare("INSERT INTO users (id, login_id, password_hash, display_name, locale, role, status, must_change_password, created_at) VALUES (?, ?, ?, ?, ?, 'member', 'pending', 0, ?)")
      .run(userId, loginId, hashPassword(password), displayName, locale, now());
    json(res, 200, { pending: true });
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/login") {
    const body = await readBody(req);
    const loginId = String(body.loginId || "").trim().toLowerCase();
    const user = db.prepare("SELECT * FROM users WHERE login_id = ?").get(loginId);
    if (!user || !checkPassword(String(body.password || ""), user.password_hash)) {
      json(res, 401, { error: "아이디 또는 비밀번호가 올바르지 않습니다." });
      return;
    }
    if (user.status === "pending") {
      json(res, 403, { error: "가입 요청이 아직 승인되지 않았습니다." });
      return;
    }
    if (user.status !== "active") {
      json(res, 403, { error: "사용이 중지된 계정입니다." });
      return;
    }
    const token = randomBytes(24).toString("hex");
    db.prepare("INSERT INTO sessions (token, user_id, created_at) VALUES (?, ?, ?)").run(token, user.id, now());
    json(res, 200, { token, user: publicUser(user) });
    return;
  }

  const user = requireUser(req, res, url);
  if (!user) return;

  if (req.method === "GET" && url.pathname === "/api/me") {
    json(res, 200, { user: publicUser(user) });
    return;
  }

  if (req.method === "PATCH" && url.pathname === "/api/me") {
    const body = await readBody(req);
    const locale = LOCALES.has(body.locale) ? body.locale : user.locale;
    const displayName = String(body.displayName || user.display_name).trim() || user.display_name;
    db.prepare("UPDATE users SET locale = ?, display_name = ? WHERE id = ?").run(locale, displayName, user.id);
    json(res, 200, { user: publicUser(db.prepare("SELECT * FROM users WHERE id = ?").get(user.id)) });
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/password") {
    const body = await readBody(req);
    const currentPassword = String(body.currentPassword || "");
    const newPassword = String(body.newPassword || "");
    if (!checkPassword(currentPassword, user.password_hash)) {
      json(res, 401, { error: "현재 비밀번호가 올바르지 않습니다." });
      return;
    }
    if (newPassword.length < 8) {
      json(res, 400, { error: "새 비밀번호는 8자 이상이어야 합니다." });
      return;
    }
    if (newPassword === RESET_PASSWORD) {
      json(res, 400, { error: "초기화 비밀번호와 다른 비밀번호를 설정해 주세요." });
      return;
    }
    db.prepare("UPDATE users SET password_hash = ?, must_change_password = 0 WHERE id = ?").run(hashPassword(newPassword), user.id);
    json(res, 200, { user: publicUser(db.prepare("SELECT * FROM users WHERE id = ?").get(user.id)) });
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/users") {
    const users = db.prepare("SELECT * FROM users WHERE status = 'active' ORDER BY display_name").all().map(publicUser);
    json(res, 200, { users });
    return;
  }

  if (url.pathname === "/api/admin/users" || url.pathname.startsWith("/api/admin/users/")) {
    if (!requireAdmin(user, res)) return;
    if (req.method === "GET" && url.pathname === "/api/admin/users") {
      const users = db.prepare("SELECT * FROM users ORDER BY created_at DESC").all().map(adminUser);
      json(res, 200, { users });
      return;
    }
    const adminMatch = url.pathname.match(/^\/api\/admin\/users\/([^/]+)\/(approve|suspend|reset-password)$/);
    const deleteMatch = url.pathname.match(/^\/api\/admin\/users\/([^/]+)$/);
    const targetId = adminMatch?.[1] || (req.method === "DELETE" ? deleteMatch?.[1] : "");
    if (!targetId) {
      json(res, 404, { error: "없는 경로입니다." });
      return;
    }
    const target = db.prepare("SELECT * FROM users WHERE id = ?").get(targetId);
    if (!target) {
      json(res, 404, { error: "사용자를 찾을 수 없습니다." });
      return;
    }
    if (target.role === "admin" || target.id === user.id) {
      json(res, 400, { error: "관리자 계정은 변경할 수 없습니다." });
      return;
    }
    if (req.method === "POST" && adminMatch?.[2] === "approve") {
      db.prepare("UPDATE users SET status = 'active' WHERE id = ?").run(target.id);
      json(res, 200, { user: adminUser(db.prepare("SELECT * FROM users WHERE id = ?").get(target.id)) });
      return;
    }
    if (req.method === "POST" && adminMatch?.[2] === "suspend") {
      db.prepare("UPDATE users SET status = 'suspended' WHERE id = ?").run(target.id);
      db.prepare("DELETE FROM sessions WHERE user_id = ?").run(target.id);
      json(res, 200, { user: adminUser(db.prepare("SELECT * FROM users WHERE id = ?").get(target.id)) });
      return;
    }
    if (req.method === "POST" && adminMatch?.[2] === "reset-password") {
      db.prepare("UPDATE users SET password_hash = ?, must_change_password = 1 WHERE id = ?").run(hashPassword(RESET_PASSWORD), target.id);
      db.prepare("DELETE FROM sessions WHERE user_id = ?").run(target.id);
      json(res, 200, { user: adminUser(db.prepare("SELECT * FROM users WHERE id = ?").get(target.id)) });
      return;
    }
    if (req.method === "DELETE" && deleteMatch) {
      db.prepare("DELETE FROM sessions WHERE user_id = ?").run(target.id);
      db.prepare("DELETE FROM receipts WHERE user_id = ?").run(target.id);
      db.prepare("DELETE FROM room_members WHERE user_id = ?").run(target.id);
      const sent = db.prepare("SELECT id FROM messages WHERE sender_id = ?").all(target.id);
      for (const message of sent) {
        db.prepare("DELETE FROM translations WHERE message_id = ?").run(message.id);
        db.prepare("DELETE FROM receipts WHERE message_id = ?").run(message.id);
      }
      db.prepare("DELETE FROM messages WHERE sender_id = ?").run(target.id);
      db.prepare("DELETE FROM users WHERE id = ?").run(target.id);
      json(res, 200, { ok: true });
      return;
    }
    json(res, 404, { error: "없는 경로입니다." });
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/rooms") {
    const rooms = db.prepare(`
      SELECT r.* FROM rooms r
      JOIN room_members m ON m.room_id = r.id
      WHERE m.user_id = ?
    `).all(user.id).map((room) => presentRoom(room, user))
      .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
    json(res, 200, { rooms });
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/rooms/direct") {
    const body = await readBody(req);
    const otherId = String(body.userId || "");
    const other = db.prepare("SELECT * FROM users WHERE id = ?").get(otherId);
    if (!other) {
      json(res, 404, { error: "상대를 찾을 수 없습니다." });
      return;
    }
    const existing = db.prepare(`
      SELECT r.* FROM rooms r
      WHERE r.kind = 'direct'
        AND (SELECT COUNT(*) FROM room_members WHERE room_id = r.id) = 2
        AND EXISTS (SELECT 1 FROM room_members WHERE room_id = r.id AND user_id = ?)
        AND EXISTS (SELECT 1 FROM room_members WHERE room_id = r.id AND user_id = ?)
    `).get(user.id, other.id);
    if (existing) {
      json(res, 200, { room: presentRoom(existing, user) });
      return;
    }
    const roomId = id();
    const stamp = now();
    db.prepare("INSERT INTO rooms (id, kind, title, created_by, created_at) VALUES (?, 'direct', NULL, ?, ?)").run(roomId, user.id, stamp);
    const add = db.prepare("INSERT INTO room_members (room_id, user_id, last_read_at) VALUES (?, ?, ?)");
    add.run(roomId, user.id, stamp);
    if (other.id !== user.id) add.run(roomId, other.id, null);
    json(res, 200, { room: presentRoom(db.prepare("SELECT * FROM rooms WHERE id = ?").get(roomId), user) });
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/rooms/group") {
    const body = await readBody(req);
    const title = String(body.title || "").trim() || "그룹 대화";
    const memberIds = [...new Set([user.id, ...((Array.isArray(body.memberIds) ? body.memberIds : []).map(String))])];
    if (memberIds.length < 2) {
      json(res, 400, { error: "그룹에는 두 명 이상이 필요합니다." });
      return;
    }
    const roomId = id();
    const stamp = now();
    db.prepare("INSERT INTO rooms (id, kind, title, created_by, created_at) VALUES (?, 'group', ?, ?, ?)").run(roomId, title, user.id, stamp);
    const add = db.prepare("INSERT INTO room_members (room_id, user_id, last_read_at) VALUES (?, ?, ?)");
    for (const memberId of memberIds) {
      if (db.prepare("SELECT 1 FROM users WHERE id = ?").get(memberId)) add.run(roomId, memberId, memberId === user.id ? stamp : null);
    }
    json(res, 200, { room: presentRoom(db.prepare("SELECT * FROM rooms WHERE id = ?").get(roomId), user) });
    return;
  }

  const roomMatch = url.pathname.match(/^\/api\/rooms\/([^/]+)(?:\/(messages|read|typing|events))?$/);
  if (roomMatch) {
    const roomId = roomMatch[1];
    const action = roomMatch[2] || "";
    const room = db.prepare("SELECT * FROM rooms WHERE id = ?").get(roomId);
    if (!room || !isMember(roomId, user.id)) {
      json(res, 404, { error: "대화를 찾을 수 없습니다." });
      return;
    }

    if (req.method === "GET" && !action) {
      json(res, 200, { room: presentRoom(room, user) });
      return;
    }

    if (req.method === "GET" && action === "messages") {
      markRoomRead(roomId, user.id);
      const rows = db.prepare("SELECT * FROM messages WHERE room_id = ? ORDER BY created_at ASC").all(roomId);
      json(res, 200, { messages: rows.map((row) => presentMessage(row, user)), room: presentRoom(room, user) });
      return;
    }

    if (req.method === "POST" && action === "messages") {
      const body = await readBody(req);
      const text = String(body.text || "").trim();
      if (!text) {
        json(res, 400, { error: "메시지를 입력해 주세요." });
        return;
      }
      const messageId = id();
      const stamp = now();
      db.prepare("INSERT INTO messages (id, room_id, sender_id, original_text, original_locale, created_at) VALUES (?, ?, ?, ?, ?, ?)")
        .run(messageId, roomId, user.id, text, user.locale, stamp);
      const receipt = db.prepare("INSERT INTO receipts (message_id, user_id, read_at) VALUES (?, ?, ?)");
      for (const member of roomMembers(roomId)) {
        receipt.run(messageId, member.id, member.id === user.id ? stamp : null);
      }
      const saved = db.prepare("SELECT * FROM messages WHERE id = ?").get(messageId);
      emit(roomId, { type: "message", roomId, messageId });
      json(res, 200, { message: presentMessage(saved, user) });
      fillTranslations(saved).catch(() => undefined);
      return;
    }

    if (req.method === "POST" && action === "read") {
      markRoomRead(roomId, user.id);
      json(res, 200, { ok: true });
      return;
    }

    if (req.method === "POST" && action === "typing") {
      const body = await readBody(req);
      const on = Boolean(body.typing);
      const key = `${roomId}:${user.id}`;
      if (on) typing.set(key, Date.now());
      else typing.delete(key);
      emit(roomId, { type: "typing", roomId, userId: user.id, displayName: user.display_name, typing: on });
      json(res, 200, { ok: true });
      return;
    }

    if (req.method === "GET" && action === "events") {
      res.writeHead(200, {
        "content-type": "text/event-stream; charset=utf-8",
        "cache-control": "no-cache, no-transform",
        connection: "keep-alive",
      });
      res.write(`data: ${JSON.stringify({ type: "ready", roomId })}\n\n`);
      const client = { res, userId: user.id };
      if (!live.has(roomId)) live.set(roomId, new Set());
      live.get(roomId).add(client);
      markRoomRead(roomId, user.id);
      const ping = setInterval(() => {
        try { res.write(": ping\n\n"); } catch { clearInterval(ping); }
      }, 15000);
      req.on("close", () => {
        clearInterval(ping);
        live.get(roomId)?.delete(client);
      });
      return;
    }
  }

  json(res, 404, { error: "없는 경로입니다." });
}

seedIfEmpty();
ensureAdmin();

const app = createServer(async (req, res) => {
  try {
    const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
    if (url.pathname.startsWith("/api/")) {
      await handleApi(req, res, url);
      return;
    }
    if (serveStatic(req, res, url)) return;
    res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
    res.end(readFileSync(join(PUBLIC, "index.html")));
  } catch (error) {
    json(res, 500, { error: error instanceof Error ? error.message : "server error" });
  }
});

app.listen(PORT, HOST, () => {
  console.log(`messenger http://${HOST}:${PORT}`);
});

async function proxyAi(req, res) {
  try {
    const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
    const target = `${AI_SERVER_URL}${url.pathname}${url.search}`;
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const headers = { "content-type": req.headers["content-type"] || "application/json" };
    if (req.headers.authorization) headers.authorization = req.headers.authorization;
    const response = await fetch(target, {
      method: req.method,
      headers,
      body: req.method === "GET" || req.method === "HEAD" ? undefined : Buffer.concat(chunks),
    });
    const buf = Buffer.from(await response.arrayBuffer());
    res.writeHead(response.status, {
      "content-type": response.headers.get("content-type") || "application/json; charset=utf-8",
      "access-control-allow-origin": "*",
    });
    res.end(buf);
  } catch (error) {
    json(res, 502, { error: error instanceof Error ? error.message : "ai proxy error" });
  }
}

if (PROXY_PORT > 0) {
  createServer((req, res) => {
    if (req.method === "OPTIONS") {
      res.writeHead(204, {
        "access-control-allow-origin": "*",
        "access-control-allow-headers": "content-type, authorization",
        "access-control-allow-methods": "GET,POST,OPTIONS",
      });
      res.end();
      return;
    }
    proxyAi(req, res);
  }).listen(PROXY_PORT, HOST, () => {
    console.log(`translate proxy http://${HOST}:${PROXY_PORT} -> ${AI_SERVER_URL}`);
  });
}

setInterval(() => {
  const cutoff = Date.now() - 4000;
  for (const [key, at] of typing) {
    if (at < cutoff) {
      typing.delete(key);
      const [roomId, userId] = key.split(":");
      emit(roomId, { type: "typing", roomId, userId, typing: false });
    }
  }
}, 1500);
