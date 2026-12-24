const LOCALES = [
  { id: "ko", label: "한국어" },
  { id: "en", label: "English" },
  { id: "vi", label: "Tiếng Việt" },
  { id: "zh", label: "中文" },
  { id: "ja", label: "日本語" },
];

const LOGIN_FLAGS = [
  { id: "ko", flag: "🇰🇷", label: "한국어" },
  { id: "vi", flag: "🇻🇳", label: "Tiếng Việt" },
  { id: "en", flag: "🇺🇸", label: "English" },
];

const I18N = {
  ko: { login: "로그인", register: "가입요청", loginId: "아이디", password: "비밀번호", name: "이름", language: "언어", subtitle: "회사 직원용 웹 메신저", chats: "대화", settings: "설정", direct: "1:1", group: "그룹", send: "보내기", message: "메시지", typing: "입력 중…", read: "읽음", original: "원문 보기", translated: "번역 보기", translating: "번역 중…", logout: "로그아웃", empty: "대화를 선택하세요.", createGroup: "그룹 만들기", startDirect: "대화 시작", members: "참가자", noRooms: "아직 대화가 없습니다.", install: "홈 화면에 추가하면 앱처럼 쓸 수 있습니다.", pendingSent: "가입 요청을 보냈습니다. 관리자 승인 후 로그인할 수 있습니다.", accounts: "계정관리", approve: "허가", suspend: "사용중지", remove: "삭제", resetPassword: "비밀번호 초기화", pending: "승인 대기", active: "사용 중", suspended: "사용중지", newPassword: "새 비밀번호", savePassword: "비밀번호 저장", changePassword: "비밀번호 설정" },
  en: { login: "Sign in", register: "Request access", loginId: "ID", password: "Password", name: "Name", language: "Language", subtitle: "Company web messenger", chats: "Chats", settings: "Settings", direct: "Direct", group: "Group", send: "Send", message: "Message", typing: "typing…", read: "Read", original: "Original", translated: "Translation", translating: "Translating…", logout: "Sign out", empty: "Select a chat.", createGroup: "New group", startDirect: "Start chat", members: "Members", noRooms: "No chats yet.", install: "Add to the home screen to use it like an app.", pendingSent: "Access request sent. You can sign in after an admin approves it.", accounts: "Accounts", approve: "Approve", suspend: "Suspend", remove: "Delete", resetPassword: "Reset password", pending: "Pending", active: "Active", suspended: "Suspended", newPassword: "New password", savePassword: "Save password", changePassword: "Set password" },
  vi: { login: "Đăng nhập", register: "Yêu cầu tham gia", loginId: "Tài khoản", password: "Mật khẩu", name: "Tên", language: "Ngôn ngữ", subtitle: "Tin nhắn nội bộ công ty", chats: "Trò chuyện", settings: "Cài đặt", direct: "1:1", group: "Nhóm", send: "Gửi", message: "Tin nhắn", typing: "đang nhập…", read: "Đã xem", original: "Bản gốc", translated: "Bản dịch", translating: "Đang dịch…", logout: "Đăng xuất", empty: "Chọn một cuộc trò chuyện.", createGroup: "Tạo nhóm", startDirect: "Bắt đầu", members: "Thành viên", noRooms: "Chưa có cuộc trò chuyện.", install: "Thêm vào màn hình chính để dùng như ứng dụng.", pendingSent: "Đã gửi yêu cầu. Bạn có thể đăng nhập sau khi quản trị viên duyệt.", accounts: "Tài khoản", approve: "Duyệt", suspend: "Tạm dừng", remove: "Xóa", resetPassword: "Đặt lại mật khẩu", pending: "Chờ duyệt", active: "Đang dùng", suspended: "Tạm dừng", newPassword: "Mật khẩu mới", savePassword: "Lưu mật khẩu", changePassword: "Đặt mật khẩu" },
  zh: { login: "登录", register: "申请加入", loginId: "账号", password: "密码", name: "姓名", language: "语言", subtitle: "公司内部网页信使", chats: "聊天", settings: "设置", direct: "单聊", group: "群聊", send: "发送", message: "消息", typing: "正在输入…", read: "已读", original: "原文", translated: "译文", translating: "翻译中…", logout: "退出", empty: "请选择对话。", createGroup: "创建群聊", startDirect: "开始聊天", members: "成员", noRooms: "还没有对话。", install: "添加到主屏幕后可像应用一样使用。", pendingSent: "已提交申请。管理员批准后即可登录。", accounts: "账号管理", approve: "批准", suspend: "停用", remove: "删除", resetPassword: "重置密码", pending: "待批准", active: "使用中", suspended: "已停用", newPassword: "新密码", savePassword: "保存密码", changePassword: "设置密码" },
  ja: { login: "ログイン", register: "参加申請", loginId: "ID", password: "パスワード", name: "名前", language: "言語", subtitle: "社内向けウェブメッセンジャー", chats: "トーク", settings: "設定", direct: "1:1", group: "グループ", send: "送信", message: "メッセージ", typing: "入力中…", read: "既読", original: "原文", translated: "翻訳", translating: "翻訳中…", logout: "ログアウト", empty: "トークを選んでください。", createGroup: "グループ作成", startDirect: "トーク開始", members: "メンバー", noRooms: "まだトークがありません。", install: "ホーム画面に追加するとアプリのように使えます。", pendingSent: "申請を送りました。管理者の承認後にログインできます。", accounts: "アカウント管理", approve: "承認", suspend: "利用停止", remove: "削除", resetPassword: "パスワード初期化", pending: "承認待ち", active: "利用中", suspended: "停止中", newPassword: "新しいパスワード", savePassword: "パスワードを保存", changePassword: "パスワード設定" },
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
  notice: "",
  sheet: "",
  adminUsers: [],
  locale: readSavedLocale(),
};

function readSavedLocale() {
  const saved = localStorage.getItem("modu.locale") || "ko";
  return I18N[saved] ? saved : "ko";
}

function persistLocale(locale) {
  const next = I18N[locale] ? locale : "ko";
  state.locale = next;
  localStorage.setItem("modu.locale", next);
}

const app = document.getElementById("app");
let events = null;
let pollTimer = 0;
let typingTimer = 0;
let pinned = true;

function t(key) {
  const locale = state.user?.locale || state.locale || "ko";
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
  const locale = state.locale || "ko";
  const copy = I18N[locale] || I18N.ko;
  app.innerHTML = `
    <div class="auth">
      <form class="card" id="auth-form">
        <div class="flag-row">
          ${LOGIN_FLAGS.map((item) => `<button class="flag-btn ${item.id === locale ? "active" : ""}" type="button" data-flag="${item.id}" title="${item.label}">${item.flag}</button>`).join("")}
        </div>
        <h1>ModuMessanger</h1>
        <p>${copy.subtitle}</p>
        <label>${copy.loginId}<input name="loginId" autocomplete="username" required /></label>
        ${state.authMode === "register" ? `<label>${copy.name}<input name="displayName" required /></label>` : ""}
        <label>${copy.password}<input name="password" type="password" autocomplete="current-password" required /></label>
        <div class="error">${state.error}</div>
        ${state.notice ? `<p class="notice">${state.notice}</p>` : ""}
        <button class="primary" type="submit">${state.authMode === "login" ? copy.login : copy.register}</button>
        <button class="ghost" type="button" id="toggle-auth">${state.authMode === "login" ? copy.register : copy.login}</button>
      </form>
    </div>`;
  document.querySelectorAll("[data-flag]").forEach((button) => {
    button.onclick = () => {
      persistLocale(button.dataset.flag);
      state.notice = "";
      renderAuth();
    };
  });
  document.getElementById("toggle-auth").onclick = () => {
    state.authMode = state.authMode === "login" ? "register" : "login";
    state.error = "";
    state.notice = "";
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
        locale: state.locale || "ko",
      };
      const result = await api(path, { method: "POST", body: JSON.stringify(body) });
      if (state.authMode === "register") {
        state.authMode = "login";
        state.notice = t("pendingSent");
        state.error = "";
        renderAuth();
        return;
      }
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
            ${state.user.role === "admin" ? `<button class="icon-btn" id="open-accounts" title="${t("accounts")}">계정</button>` : ""}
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

function statusLabel(status) {
  return t(status) || status;
}

function renderPasswordChange() {
  app.innerHTML = `
    <div class="auth">
      <form class="card" id="password-form">
        <h1>${t("changePassword")}</h1>
        <label>${t("password")}<input name="currentPassword" type="password" autocomplete="current-password" required /></label>
        <label>${t("newPassword")}<input name="newPassword" type="password" autocomplete="new-password" required /></label>
        <div class="error">${state.error}</div>
        <button class="primary" type="submit">${t("savePassword")}</button>
      </form>
    </div>`;
  document.getElementById("password-form").onsubmit = async (event) => {
    event.preventDefault();
    const data = new FormData(event.target);
    try {
      const result = await api("/api/password", {
        method: "POST",
        body: JSON.stringify({
          currentPassword: data.get("currentPassword"),
          newPassword: data.get("newPassword"),
        }),
      });
      state.user = result.user;
      state.error = "";
      await bootApp();
    } catch (error) {
      state.error = error.message;
      renderPasswordChange();
    }
  };
}

function sheetView() {
  if (state.sheet === "accounts") {
    return `
      <div class="sheet-backdrop" id="sheet">
        <div class="sheet accounts">
          <strong>${t("accounts")}</strong>
          ${state.adminUsers.map((user) => `
            <div class="account-row">
              <div>
                <strong>${escapeHtml(user.displayName)}</strong>
                <small>${escapeHtml(user.loginId)} · ${statusLabel(user.status)}</small>
              </div>
              ${user.role === "admin" ? "" : `
                <div class="account-actions">
                  ${user.status !== "active" ? `<button class="ghost" data-approve="${user.id}">${t("approve")}</button>` : ""}
                  ${user.status === "active" ? `<button class="ghost" data-suspend="${user.id}">${t("suspend")}</button>` : ""}
                  <button class="ghost" data-reset="${user.id}">${t("resetPassword")}</button>
                  <button class="ghost danger" data-delete="${user.id}">${t("remove")}</button>
                </div>`}
            </div>`).join("")}
        </div>
      </div>`;
  }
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
  const accounts = document.getElementById("open-accounts");
  if (accounts) {
    accounts.onclick = async () => {
      const result = await api("/api/admin/users");
      state.adminUsers = result.users;
      state.sheet = "accounts";
      renderShell();
    };
  }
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
      persistLocale(result.user.locale);
      state.sheet = "";
      await refreshRooms();
      if (state.room) await loadMessages();
      renderShell();
    };
  }
  const refreshAccounts = async () => {
    const result = await api("/api/admin/users");
    state.adminUsers = result.users;
    renderShell();
  };
  document.querySelectorAll("[data-approve]").forEach((button) => {
    button.onclick = async () => {
      await api(`/api/admin/users/${button.dataset.approve}/approve`, { method: "POST", body: "{}" });
      await refreshAccounts();
    };
  });
  document.querySelectorAll("[data-suspend]").forEach((button) => {
    button.onclick = async () => {
      await api(`/api/admin/users/${button.dataset.suspend}/suspend`, { method: "POST", body: "{}" });
      await refreshAccounts();
    };
  });
  document.querySelectorAll("[data-reset]").forEach((button) => {
    button.onclick = async () => {
      await api(`/api/admin/users/${button.dataset.reset}/reset-password`, { method: "POST", body: "{}" });
      await refreshAccounts();
    };
  });
  document.querySelectorAll("[data-delete]").forEach((button) => {
    button.onclick = async () => {
      await api(`/api/admin/users/${button.dataset.delete}`, { method: "DELETE" });
      await refreshAccounts();
    };
  });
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
  persistLocale(state.user.locale);
  if (state.user.mustChangePassword) {
    renderPasswordChange();
    return;
  }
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
  navigator.serviceWorker.register("/sw.js?v=4").catch(() => undefined);
}

if (state.token) {
  bootApp().catch(() => {
    localStorage.removeItem("modu.token");
    renderAuth();
  });
} else {
  renderAuth();
}
