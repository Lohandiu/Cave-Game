import * as network from './network.js';

const MAX_MESSAGES = 60;
const MAX_LEN = 120;

let logEl = null;
let inputEl = null;
let chatEl = null;
let toggleBtn = null;
let headerEl = null;
let isOpen = false;

export function isChatOpen() { return isOpen; }

export function initChat() {
  logEl = document.getElementById('chatLog');
  inputEl = document.getElementById('chatInput');
  chatEl = document.getElementById('chat');
  toggleBtn = document.getElementById('chatToggleBtn');
  headerEl = document.getElementById('chatHeader');
  if (!logEl || !inputEl || !chatEl) return;

  inputEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      const text = inputEl.value.trim();
      if (text) {
        if (network.isConnected()) {
          network.send({ type: 'chat', text });
        } else {
          addChatMessage(network.getMyName(), text, 'player');
        }
      }
      inputEl.value = '';
      closeChat();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      inputEl.value = '';
      closeChat();
    } else {
      e.stopPropagation();
    }
  });

  logEl.addEventListener('click', () => {
    if (!isOpen) openChat();
  });

  if (toggleBtn) {
    toggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleChatVisibility();
    });
  }

  if (headerEl) {
    headerEl.addEventListener('click', (e) => {
      if (e.target === toggleBtn) return;
      if (chatEl.classList.contains('minimized')) {
        chatEl.classList.remove('minimized');
        if (toggleBtn) toggleBtn.textContent = '—';
      }
    });
  }
}

function toggleChatVisibility() {
  if (!chatEl || !toggleBtn) return;
  const wasMinimized = chatEl.classList.contains('minimized');
  if (wasMinimized) {
    chatEl.classList.remove('minimized');
    toggleBtn.textContent = '—';
    toggleBtn.title = 'Скрыть чат';
  } else {
    // Если открыт — закрываем и минимизируем
    if (isOpen) closeChat();
    chatEl.classList.add('minimized');
    toggleBtn.textContent = '💬';
    toggleBtn.title = 'Показать чат';
  }
}

export function openChat() {
  if (!chatEl || isOpen) return;
  // Всегда разворачиваем при открытии
  chatEl.classList.remove('minimized');
  if (toggleBtn) { toggleBtn.textContent = '—'; toggleBtn.title = 'Скрыть чат'; }
  isOpen = true;
  chatEl.classList.add('open');
  inputEl.focus();
}

export function closeChat() {
  if (!chatEl || !isOpen) return;
  isOpen = false;
  chatEl.classList.remove('open');
  inputEl.blur();
}

export function addChatMessage(author, text, type = 'player') {
  if (!logEl) return;
  if (!text) return;
  text = String(text).slice(0, MAX_LEN);

  const row = document.createElement('div');
  row.className = 'chat-msg ' + type;
  if (type === 'system' || type === 'rare' || type === 'danger') {
    row.innerHTML = `<span class="chat-text">${escapeHtml(text)}</span>`;
  } else {
    row.innerHTML = `<span class="chat-author">${escapeHtml(author)}:</span><span class="chat-text">${escapeHtml(text)}</span>`;
  }
  logEl.appendChild(row);

  while (logEl.children.length > MAX_MESSAGES) {
    logEl.removeChild(logEl.firstChild);
  }
  logEl.scrollTop = logEl.scrollHeight;
}

function escapeHtml(s) {
  return s.replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[c]);
}

export function handleChatFromServer(msg) {
  if (!msg || !msg.text) return;
  const author = msg.name || '???';
  addChatMessage(author, msg.text, 'player');
}