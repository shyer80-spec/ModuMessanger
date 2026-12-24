const LOCALES = [
  { id: "ko", label: "한국어" },
  { id: "en", label: "English" },
  { id: "vi", label: "Tiếng Việt" },
  { id: "zh", label: "中文" },
  { id: "ja", label: "日本語" },
];

const I18N = {
  ko: { login: "로그인", register: "가입", loginId: "아이디", password: "비밀번호", name: "이름", language: "언어", chats: "대화", settings: "설정", direct: "1:1", group: "그룹", send: "보내기", message: "메시지", typing: "입력 중…", read: "읽음", original: "원문 보기", translated: "번역 보기", translating: "번역 중…", logout: "로그아웃", empty: "대화를 선택하세요.", createGroup: "그룹 만들기", startDirect: "대화 시작", members: "참가자", noRooms: "아직 대화가 없습니다.", install: "홈 화면에 추가하면 앱처럼 쓸 수 있습니다." },
  en: { login: "Sign in", register: "Register", loginId: "ID", password: "Password", name: "Name", language: "Language", chats: "Chats", settings: "Settings", direct: "Direct", group: "Group", send: "Send", message: "Message", typing: "typing…", read: "Read", original: "Original", translated: "Translation", translating: "Translating…", logout: "Sign out", empty: "Select a chat.", createGroup: "New group", startDirect: "Start chat", members: "Members", noRooms: "No chats yet.", install: "Add to the home screen to use it like an app." },
  vi: { login: "Đăng nhập", register: "Đăng ký", loginId: "Tài khoản", password: "Mật khẩu", name: "Tên", language: "Ngôn ngữ", chats: "Trò chuyện", settings: "Cài đặt", direct: "1:1", group: "Nhóm", send: "Gửi", message: "Tin nhắn", typing: "đang nhập…", read: "Đã xem", original: "Bản gốc", translated: "Bản dịch", translating: "Đang dịch…", logout: "Đăng xuất", empty: "Chọn một cuộc trò chuyện.", createGroup: "Tạo nhóm", startDirect: "Bắt đầu", members: "Thành viên", noRooms: "Chưa có cuộc trò chuyện.", install: "Thêm vào màn hình chính để dùng như ứng dụng." },
  zh: { login: "登录", register: "注册", loginId: "账号", password: "密码", name: "姓名", language: "语言", chats: "聊天", settings: "设置", direct: "单聊", group: "群聊", send: "发送", message: "消息", typing: "正在输入…", read: "已读", original: "原文", translated: "译文", translating: "翻译中…", logout: "退出", empty: "请选择对话。", createGroup: "创建群聊", startDirect: "开始聊天", members: "成员", noRooms: "还没有对话。", install: "添加到主屏幕后可像应用一样使用。" },
  ja: { login: "ログイン", register: "登録", loginId: "ID", password: "パスワード", name: "名前", language: "言語", chats: "トーク", settings: "設定", direct: "1:1", group: "グループ", send: "送信", message: "メッセージ", typing: "入力中…", read: "既読", original: "原文", translated: "翻訳", translating: "翻訳中…", logout: "ログアウト", empty: "トークを選んでください。", createGroup: "グループ作成", startDirect: "トーク開始", members: "メンバー", noRooms: "まだトークがありません。", install: "ホーム画面に追加するとアプリのように使えます。" },
};

const state = {
  token: localStorage.getItem("modu.token") || "",
  user: null,
  rooms: [],
  users: [],
  room: null,
  messages: [],
  typingName: "",
  showOriginal: {},
  authMode: "login",
  error: "",
  sheet: "",
};

const app = document.getElementById("app");
let events = null;
let pollTimer = 0;
let typingTimer = 0;
let pinned = true;

function t(key) {
  const locale = state.user?.locale || "ko";
  return (I18N[locale] || I18N.ko)[key] || I18N.ko[key] || key;
}

async function api(path, options = {}) {
  const headers = { ...(options.body ? { "content-type": "application/json" } : {}), ...(state.token ? { authorization: `Bearer ${state.token}` } : {}) };
  const response = await fetch(path, { ...options, headers });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || "요청에 실패했습니다.");
  return body;
}

function stamp(iso) {
  const date = new Date(iso);
  return date.toLocaleTimeString(state.user?.locale || "ko", { hour: "2-digit", minute: "2-digit" });
}

function dayLabel(iso) {
  return new Date(iso).toLocaleDateString(state.user?.locale || "ko", { year: "numeric", month: "long", day: "numeric", weekday: "short" });
}

function dayKey(iso) {
  const date = new Date(iso);
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function initials(name) {
  return String(name || "?").trim().slice(0, 1).toUpperCase();
}

function renderAuth() {
  const locale = "ko";
  app.innerHTML = `
    <div class="auth">
      <form class="card" id="auth-form">
        <h1>ModuMessanger</h1>
        <p>회사 직원용 웹 메신저</p>
        <label>${I18N[locale].loginId}<input name="loginId" autocomplete="username" required /></label>
        ${state.authMode === "register" ? `<label>${I18N[locale].name}<input name="displayName" required /></label>` : ""}
        <label>${I18N[locale].password}<input name="password" type="password" autocomplete="current-password" required /></label>
        ${state.authMode === "register" ? `<label>${I18N[locale].language}<select name="locale">${LOCALES.map((item) => `<option value="${item.id}">${item.label}</option>`).join("")}</select></label>` : ""}
        <div class="error">${state.error}</div>
        <button class="primary" type="submit">${state.authMode === "login" ? I18N[locale].login : I18N[locale].register}</button>
        <button class="ghost" type="button" id="toggle-auth">${state.authMode === "login" ? I18N[locale].register : I18N[locale].login}</button>
        <p>예시 계정: kim / lan / john, 비밀번호 demo1234</p>
      </form>
    </div>`;
  document.getElementById("toggle-auth").onclick = () => {
    state.authMode = state.authMode === "login" ? "register" : "login";
    state.error = "";
    renderAuth();
  };
  document.getElementById("auth-form").onsubmit = async (event) => {
    event.preventDefault();
    const data = new FormData(event.target);
    try {
      const path = state.authMode === "login" ? "/api/login" : "/api/register";
      const body = {
        loginId: data.get("loginId"),
        password: data.get("password"),
        displayName: data.get("displayName"),
        locale: data.get("locale") || "ko",
      };
      const result = await api(path, { method: "POST", body: JSON.stringify(body) });
      state.token = result.token;
      state.user = result.user;
      localStorage.setItem("modu.token", result.token);
      await bootApp();
    } catch (error) {
      state.error = error.message;
      renderAuth();
    }
  };
}

function renderShell() {
  const room = state.room;
  app.innerHTML = `
    <div class="shell ${room ? "chat-open" : ""}">
      <aside class="sidebar">
        <div class="side-head">
          <div>
            <strong>${state.user.displayName}</strong>
            <small>${LOCALES.find((item) => item.id === state.user.locale)?.label || state.user.locale}</small>
          </div>
          <div class="side-actions">
            <button class="icon-btn" id="new-direct" title="${t("direct")}">1:1</button>
            <button class="icon-btn" id="new-group" title="${t("group")}">G</button>
            <button class="icon-btn" id="open-settings" title="${t("settings")}">⚙</button>
          </div>
        </div>
        <div class="room-list">
          ${state.rooms.length ? state.rooms.map(roomRow).join("") : `<div class="empty">${t("noRooms")}</div>`}
        </div>
      </aside>
      <section class="chat-window">
        ${room ? chatView(room) : `<div class="empty">${t("empty")}<p>${t("install")}</p></div>`}
      </section>
      ${state.sheet ? sheetView() : ""}
    </div>`;
  bindShell();
  if (room) bindChat();
}

function roomRow(room) {
  const last = room.lastMessage;
  return `
    <button class="room ${state.room?.id === room.id ? "active" : ""}" data-room="${room.id}">
      <div class="avatar">${initials(room.title)}</div>
      <div>
        <strong>${escapeHtml(room.title)}</strong>
        <div class="preview">${escapeHtml(last ? last.displayText : "")}</div>
      </div>
      <div class="meta-col">
        <span>${last ? stamp(last.createdAt) : ""}</span>
        ${room.unread ? `<span class="badge">${room.unread}</span>` : ""}
      </div>
    </button>`;
}

function chatView(room) {
  return `
    <header>
      <button class="icon-btn back" id="back-list">←</button>
      <div>
        <strong>${escapeHtml(room.title)}</strong>
        <small>${room.kind === "group" ? `${room.members.length} · ${t("group")}` : t("direct")}</small>
      </div>
    </header>
    <div class="chat-scroll-wrap">
      <div class="chat-scroll" id="chat-scroll">${messageHtml()}</div>
      <button class="jump top" id="jump-top" hidden>↑</button>
      <button class="jump bottom" id="jump-bottom" hidden>↓</button>
    </div>
    <div class="typing" id="typing">${state.typingName ? `${escapeHtml(state.typingName)} ${t("typing")}` : ""}</div>
    <form class="chat-compose" id="compose">
      <input name="text" autocomplete="off" placeholder="${t("message")}" />
      <button class="primary" type="submit">${t("send")}</button>
    </form>`;
}

function messageHtml() {
  let lastDay = "";
  return state.messages.map((message) => {
    const mine = message.senderId === state.user.id;
    const day = dayKey(message.createdAt);
    const chip = day !== lastDay ? `<div class="day-chip">${dayLabel(message.createdAt)}</div>` : "";
    lastDay = day;
    const showingOriginal = state.showOriginal[message.id];
    const text = showingOriginal ? message.originalText : message.displayText;
    const toggle = message.translated || message.translationStatus === "pending"
      ? `<button class="text-toggle" data-toggle="${message.id}">${message.translationStatus === "pending" ? t("translating") : showingOriginal ? t("translated") : t("original")}</button>`
      : "";
    const read = mine
      ? `<span class="${message.read ? "read-mark" : ""}">${message.read ? t("read") : message.unreadCount}</span>`
      : "";
    return `
      ${chip}
      ${!mine && state.room?.kind === "group" ? `<div class="sender">${escapeHtml(message.senderName)}</div>` : ""}
      <div class="bubble-row ${mine ? "mine" : ""}">
        <div class="bubble">${escapeHtml(text)}${toggle}</div>
        <div class="bubble-meta">${read}<span>${stamp(message.createdAt)}</span></div>
      </div>`;
  }).join("");
}

function sheetView() {
  if (state.sheet === "settings") {
    return `
      <div class="sheet-backdrop" id="sheet">
        <div class="sheet">
          <strong>${t("settings")}</strong>
          <label>${t("language")}
            <select id="locale-select">${LOCALES.map((item) => `<option value="${item.id}" ${item.id === state.user.locale ? "selected" : ""}>${item.label}</option>`).join("")}</select>
          </label>
          <button class="primary" id="save-locale">${t("settings")}</button>
          <button class="ghost" id="logout">${t("logout")}</button>
        </div>
      </div>`;
  }
  const group = state.sheet === "group";
  return `
    <div class="sheet-backdrop" id="sheet">
      <div class="sheet">
        <strong>${group ? t("createGroup") : t("startDirect")}</strong>
        ${group ? `<input id="group-title" placeholder="${t("group")}" />` : ""}
        ${state.users.filter((user) => user.id !== state.user.id).map((user) => `
          <label class="pick">
            <input type="${group ? "checkbox" : "radio"}" name="pick" value="${user.id}" />
            <span>${escapeHtml(user.displayName)} · ${user.locale}</span>
          </label>`).join("")}
        <button class="primary" id="create-room">${group ? t("createGroup") : t("startDirect")}</button>
      </div>
    </div>`;
}

function bindShell() {
  document.querySelectorAll("[data-room]").forEach((button) => {
    button.onclick = () => openRoom(button.dataset.room);
  });
  document.getElementById("new-direct").onclick = () => { state.sheet = "direct"; renderShell(); };
  document.getElementById("new-group").onclick = () => { state.sheet = "group"; renderShell(); };
  document.getElementById("open-settings").onclick = () => { state.sheet = "settings"; renderShell(); };
  const sheet = document.getElementById("sheet");
  if (sheet) {
    sheet.onclick = (event) => { if (event.target.id === "sheet") { state.sheet = ""; renderShell(); } };
  }
  const saveLocale = document.getElementById("save-locale");
  if (saveLocale) {
    saveLocale.onclick = async () => {
      const locale = document.getElementById("locale-select").value;
      const result = await api("/api/me", { method: "PATCH", body: JSON.stringify({ locale }) });
      state.user = result.user;
      state.sheet = "";
      await refreshRooms();
      if (state.room) await loadMessages();
      renderShell();
    };
  }
  const logout = document.getElementById("logout");
  if (logout) logout.onclick = () => {
    localStorage.removeItem("modu.token");
    location.reload();
  };
  const create = document.getElementById("create-room");
  if (create) {
    create.onclick = async () => {
      const picked = [...document.querySelectorAll('input[name="pick"]:checked')].map((input) => input.value);
      if (state.sheet === "direct") {
        if (!picked[0]) return;
        const result = await api("/api/rooms/direct", { method: "POST", body: JSON.stringify({ userId: picked[0] }) });
        state.sheet = "";
        await refreshRooms();
        await openRoom(result.room.id);
        return;
      }
      const title = document.getElementById("group-title").value;
      const result = await api("/api/rooms/group", { method: "POST", body: JSON.stringify({ title, memberIds: picked }) });
      state.sheet = "";
      await refreshRooms();
      await openRoom(result.room.id);
    };
  }
}

function bindChat() {
  const scroller = document.getElementById("chat-scroll");
  const jumpTop = document.getElementById("jump-top");
  const jumpBottom = document.getElementById("jump-bottom");
  const updateJump = () => {
    const overflow = scroller.scrollHeight - scroller.clientHeight > 40;
    const atBottom = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 48;
    pinned = atBottom;
    jumpTop.hidden = !overflow || scroller.scrollTop < 40;
    jumpBottom.hidden = !overflow || atBottom;
  };
  scroller.onscroll = updateJump;
  jumpTop.onclick = () => { scroller.scrollTop = 0; };
  jumpBottom.onclick = () => { scroller.scrollTop = scroller.scrollHeight; pinned = true; updateJump(); };
  if (pinned) scroller.scrollTop = scroller.scrollHeight;
  updateJump();
  document.getElementById("back-list").onclick = () => {
    closeEvents();
    state.room = null;
    renderShell();
  };
  document.querySelectorAll("[data-toggle]").forEach((button) => {
    button.onclick = () => {
      const id = button.dataset.toggle;
      state.showOriginal[id] = !state.showOriginal[id];
      renderShell();
    };
  });
  const input = document.querySelector("#compose input");
  input.oninput = () => {
    api(`/api/rooms/${state.room.id}/typing`, { method: "POST", body: JSON.stringify({ typing: true }) }).catch(() => undefined);
    clearTimeout(typingTimer);
    typingTimer = setTimeout(() => {
      api(`/api/rooms/${state.room.id}/typing`, { method: "POST", body: JSON.stringify({ typing: false }) }).catch(() => undefined);
    }, 1500);
  };
  document.getElementById("compose").onsubmit = async (event) => {
    event.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    input.value = "";
    api(`/api/rooms/${state.room.id}/typing`, { method: "POST", body: JSON.stringify({ typing: false }) }).catch(() => undefined);
    await api(`/api/rooms/${state.room.id}/messages`, { method: "POST", body: JSON.stringify({ text }) });
    await loadMessages();
    await refreshRooms();
    pinned = true;
    renderShell();
  };
}

async function refreshRooms() {
  const result = await api("/api/rooms");
  state.rooms = result.rooms;
}

async function loadMessages() {
  if (!state.room) return;
  const result = await api(`/api/rooms/${state.room.id}/messages`);
  state.messages = result.messages;
  state.room = result.room;
}

async function openRoom(roomId) {
  closeEvents();
  state.room = state.rooms.find((room) => room.id === roomId) || { id: roomId, title: "", members: [], kind: "direct" };
  await loadMessages();
  renderShell();
  events = new EventSource(`/api/rooms/${roomId}/events?token=${encodeURIComponent(state.token)}`);
  events.onmessage = async (event) => {
    const payload = JSON.parse(event.data);
    if (payload.type === "typing") {
      state.typingName = payload.typing && payload.userId !== state.user.id ? payload.displayName : "";
      const typing = document.getElementById("typing");
      if (typing) typing.textContent = state.typingName ? `${state.typingName} ${t("typing")}` : "";
      return;
    }
    await loadMessages();
    await refreshRooms();
    renderShell();
  };
}

function closeEvents() {
  if (events) events.close();
  events = null;
}

function escapeHtml(value) {
  return String(value || "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
}

async function bootApp() {
  const me = await api("/api/me");
  state.user = me.user;
  const users = await api("/api/users");
  state.users = users.users;
  await refreshRooms();
  renderShell();
  clearInterval(pollTimer);
  pollTimer = setInterval(async () => {
    if (!state.user) return;
    await refreshRooms();
    if (state.room) await loadMessages();
    const typingNow = document.activeElement && document.activeElement.closest && document.activeElement.closest("#compose");
    if (!state.sheet && !typingNow) renderShell();
  }, 2500);
}

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("/sw.js").catch(() => undefined);
}

if (state.token) {
  bootApp().catch(() => {
    localStorage.removeItem("modu.token");
    renderAuth();
  });
} else {
  renderAuth();
}
