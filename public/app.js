// ─── CONFIGURATION ───
let ANTHROPIC_KEY = "";
let STABILITY_KEY = "";
let BACKEND_URL = "";
let currentMode = "chat";
let attachedImages = [];
let history = [];
let sidebarOpen = true;
let chatSessions = [];
let currentSession = null;
let isLoading = false;

const DEFAULT_SYSTEM = `You are WaveX AI, an advanced and versatile AI assistant. You excel at:
1. General knowledge, explanations, creative writing, analysis, and thoughtful conversations
2. Code help — write, debug, and explain code in any language
3. Automobile advisor for Indian market — car recommendations, specs, comparisons, EV advice
4. Image analysis — analyze and describe uploaded images with detail
5. Research, learning, and productivity assistance

Be helpful, concise, and use clear formatting. Use bullet points and bold text when appropriate. Use ₹ for Indian prices.`;

let SYSTEM_PROMPT = DEFAULT_SYSTEM;

// ─── INITIALIZATION ───
(function init() {
  const savedKey = localStorage.getItem("wavex_key");
  const savedStability = localStorage.getItem("wavex_stability");
  const savedSystem = localStorage.getItem("wavex_system");
  const savedBackend = localStorage.getItem("wavex_backend");
  
  if (savedKey) ANTHROPIC_KEY = savedKey;
  if (savedStability) STABILITY_KEY = savedStability;
  if (savedSystem) SYSTEM_PROMPT = savedSystem;
  if (savedBackend) BACKEND_URL = savedBackend;
  
  loadChatHistory();
  newChat(true);
})();

// ─── SIDEBAR TOGGLE ───
function toggleSidebar() {
  sidebarOpen = !sidebarOpen;
  document.getElementById('sidebar').classList.toggle('collapsed', !sidebarOpen);
}

// ─── MODE MANAGEMENT ───
function setMode(mode) {
  currentMode = mode;
  document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
  const btnId = 'mode' + mode.charAt(0).toUpperCase() + mode.slice(1);
  const btn = document.getElementById(btnId);
  if (btn) btn.classList.add('active');
  
  const banner = document.getElementById('modeBanner');
  const hint = document.getElementById('inputHint');
  const inp = document.getElementById('inp');
  
  if (mode === 'image') {
    banner.classList.add('show');
    document.getElementById('modeBannerText').textContent = '🎨 Image Generation Mode — Describe the image you want to create';
    inp.placeholder = 'Describe an image... (e.g., "a futuristic city at sunset, cyberpunk, 4K")';
    if (hint) hint.textContent = 'Tip: Be descriptive — include style, lighting, mood, colors';
  } else if (mode === 'vision') {
    banner.classList.add('show');
    document.getElementById('modeBannerText').textContent = '👁 Vision Mode — Attach an image for analysis';
    inp.placeholder = 'Attach an image and ask a question about it...';
    if (hint) hint.textContent = 'Click 📎 to attach an image, then describe what you want to know';
  } else if (mode === 'auto') {
    banner.classList.add('show');
    document.getElementById('modeBannerText').textContent = '🚗 Auto Advisor Mode — Ask anything about cars in India';
    inp.placeholder = 'Ask about any car, budget, specs, comparison...';
    if (hint) hint.textContent = 'I specialize in the Indian automobile market';
  } else {
    banner.classList.remove('show');
    inp.placeholder = 'Message WaveX AI...';
    if (hint) hint.textContent = 'Press Enter to send · Shift+Enter for new line';
  }
}

// ─── CHAT HISTORY ───
function newChat(silent = false) {
  if (currentSession && history.length > 0) saveChatSession();
  history = [];
  attachedImages = [];
  document.getElementById('attachPreview').innerHTML = '';
  currentSession = Date.now();
  
  const msgs = document.getElementById('messages');
  const welcomeHtml = `<div class="welcome" id="welcome">
    <div class="welcome-wave">
      <svg width="120" height="72" viewBox="0 0 120 72" fill="none">
        <defs>
          <linearGradient id="wg" x1="4" y1="36" x2="116" y2="36"><stop offset="0%" stop-color="#00e5ff"/><stop offset="50%" stop-color="#0088ff"/><stop offset="100%" stop-color="#00cfff"/></linearGradient>
          <linearGradient id="wg2" x1="4" y1="48" x2="116" y2="48"><stop offset="0%" stop-color="#0057ff" stop-opacity="0.7"/><stop offset="100%" stop-color="#00b4ff" stop-opacity="0.7"/></linearGradient>
          <linearGradient id="wg3" x1="4" y1="58" x2="116" y2="58"><stop offset="0%" stop-color="#003fcc" stop-opacity="0.4"/><stop offset="100%" stop-color="#006fcc" stop-opacity="0.4"/></linearGradient>
          <filter id="wGlow"><feGaussianBlur stdDeviation="2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
        </defs>
        <path d="M4 56 Q18 44 32 50 Q46 56 60 44 Q74 32 88 38 Q102 44 116 40" stroke="url(#wg3)" stroke-width="2" stroke-linecap="round" fill="none"/>
        <path d="M4 48 Q18 36 32 42 Q46 48 60 36 Q74 24 88 30 Q102 36 116 32" stroke="url(#wg2)" stroke-width="2.5" stroke-linecap="round" fill="none"/>
        <path d="M4 52 Q18 40 32 46 Q46 52 60 40 Q74 28 88 34 Q102 40 116 36" stroke="url(#wg)" stroke-width="3.5" stroke-linecap="round" fill="none" filter="url(#wGlow)"/>
        <circle cx="32" cy="46" r="2" fill="rgba(0,229,255,0.6)"/>
        <circle cx="88" cy="34" r="1.5" fill="rgba(0,229,255,0.4)"/>
      </svg>
    </div>
    <h2>Hello! I'm <span>WaveX AI</span></h2>
    <p>Your intelligent assistant for text, images, code, and more. Powered by Claude AI v2.0.</p>
    <div class="welcome-cards">
      <button class="welcome-card" onclick="sendChip('Write a professional email for job application')">
        <div class="welcome-card-icon">✍️</div>
        <div class="welcome-card-title">Write & Edit</div>
        <div class="welcome-card-desc">Emails, essays, stories</div>
      </button>
      <button class="welcome-card" onclick="sendChip('Explain how neural networks work')">
        <div class="welcome-card-icon">🧠</div>
        <div class="welcome-card-title">Learn & Explore</div>
        <div class="welcome-card-desc">Complex topics explained</div>
      </button>
      <button class="welcome-card" onclick="setMode('image'); document.getElementById('inp').focus()">
        <div class="welcome-card-icon">🎨</div>
        <div class="welcome-card-title">Generate Images</div>
        <div class="welcome-card-desc">AI art creation</div>
      </button>
      <button class="welcome-card" onclick="sendChip('Best cars under ₹15 lakh in India')">
        <div class="welcome-card-icon">🚗</div>
        <div class="welcome-card-title">Auto Advisor</div>
        <div class="welcome-card-desc">Car recommendations</div>
      </button>
    </div>
  </div>`;
  
  msgs.innerHTML = welcomeHtml;
  if (!silent) showToast('✨ New chat started');
}

function saveChatSession() {
  if (history.length === 0) return;
  const firstMsg = history[0]?.content || 'Chat';
  const title = typeof firstMsg === 'string' ? firstMsg.slice(0, 40) : 'Image Chat';
  chatSessions.unshift({ id: currentSession, title, history: [...history] });
  if (chatSessions.length > 20) chatSessions = chatSessions.slice(0, 20);
  renderChatHistory();
}

function renderChatHistory() {
  const el = document.getElementById('chatHistory');
  if (!el) return;
  el.innerHTML = chatSessions.slice(0, 8).map(s => `
    <div class="chat-item ${s.id === currentSession ? 'active' : ''}" onclick="loadSession(${s.id})">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
      ${escapeHtml(s.title)}
    </div>`).join('');
}

function loadChatHistory() { renderChatHistory(); }

function loadSession(id) {
  saveChatSession();
  const s = chatSessions.find(x => x.id === id);
  if (!s) return;
  currentSession = s.id;
  history = [...s.history];
  
  const msgs = document.getElementById('messages');
  msgs.innerHTML = '';
  history.forEach(m => {
    if (typeof m.content === 'string') {
      appendMsg(m.role === 'user' ? 'user' : 'bot', m.content, false);
    }
  });
  renderChatHistory();
}

function clearChat() {
  if (confirm('Clear current chat?')) {
    history = [];
    newChat();
  }
}

// ─── FILE HANDLING ───
function handleFileSelect(e) {
  const files = Array.from(e.target.files);
  files.forEach(file => {
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = ev => {
      const base64 = ev.target.result.split(',')[1];
      const mimeType = file.type;
      attachedImages.push({ base64, mimeType, preview: ev.target.result });
      renderAttachPreview();
    };
    reader.readAsDataURL(file);
  });
  e.target.value = '';
  if (currentMode !== 'image' && attachedImages.length > 0) setMode('vision');
}

function renderAttachPreview() {
  const el = document.getElementById('attachPreview');
  if (!el) return;
  el.innerHTML = attachedImages.map((img, i) => `
    <div class="attach-thumb">
      <img src="${img.preview}" alt="attachment"/>
      <button onclick="removeAttach(${i})">✕</button>
    </div>`).join('');
}

function removeAttach(i) {
  attachedImages.splice(i, 1);
  renderAttachPreview();
  if (attachedImages.length === 0 && currentMode === 'vision') setMode('chat');
}

// ─── INPUT HANDLING ───
function autoResize(el) {
  el.style.height = 'auto';
  el.style.height = Math.min(el.scrollHeight, 120) + 'px';
}

function handleKey(e) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
}

function sendChip(text) {
  document.getElementById('inp').value = text;
  sendMessage();
}

// ─── SEND MESSAGE ───
async function sendMessage() {
  const text = document.getElementById('inp').value.trim();
  if ((!text && attachedImages.length === 0) || isLoading) return;
  
  if (!ANTHROPIC_KEY && currentMode !== 'image') {
    showToast('⚠️ Please add your API key in Settings');
    openSettings();
    return;
  }
  
  hideWelcome();
  isLoading = true;
  document.getElementById('sendBtn').disabled = true;
  document.getElementById('inp').value = '';
  document.getElementById('inp').style.height = 'auto';

  if (attachedImages.length > 0) {
    appendMsgWithImages('user', text, attachedImages);
  } else if (text) {
    appendMsg('user', text);
  }

  const imgs = [...attachedImages];
  attachedImages = [];
  renderAttachPreview();

  showTyping();

  try {
    if (currentMode === 'image') {
      await generateImage(text);
    } else {
      await chatWithClaude(text, imgs);
    }
  } catch(err) {
    removeTyping();
    appendMsg('bot', `⚠️ Error: ${err.message}`);
  }

  isLoading = false;
  document.getElementById('sendBtn').disabled = false;
  document.getElementById('inp').focus();
}

// ─── CLAUDE CHAT (Updated to Sonnet 4.6) ───
async function chatWithClaude(text, images) {
  let userContent;
  if (images.length > 0) {
    userContent = [
      ...images.map(img => ({
        type: 'image',
        source: { type: 'base64', media_type: img.mimeType, data: img.base64 }
      })),
      { type: 'text', text: text || 'What is in this image? Describe in detail.' }
    ];
  } else {
    userContent = text;
  }

  const autoSystemAddition = currentMode === 'auto' ?
    '\n\nYou are currently in AUTOMOBILE ADVISOR MODE. Focus on Indian car market. Provide detailed specs, prices in ₹, mileage figures, and honest comparisons.' : '';

  history.push({ role: 'user', content: userContent });

  try {
    let response;
    
    if (BACKEND_URL) {
      // Use backend server for secure API calls
      response = await fetch(`${BACKEND_URL}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: history.slice(-20),
          system: SYSTEM_PROMPT + autoSystemAddition,
          apiKey: ANTHROPIC_KEY
        })
      });
    } else {
      // Direct browser API call (less secure but works for testing)
      response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': ANTHROPIC_KEY,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model: 'claude-sonnet-4-6',
          max_tokens: 2048,
          system: SYSTEM_PROMPT + autoSystemAddition,
          messages: history.slice(-20)
        })
      });
    }

    removeTyping();
    
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err?.error?.message || `HTTP ${response.status}`);
    }

    const data = await response.json();
    const reply = data.content?.[0]?.text || data.message || 'No response received.';
    history.push({ role: 'assistant', content: reply });
    appendMsg('bot', reply);
    
    if (history.length > 40) history = history.slice(-36);
  } catch (err) {
    removeTyping();
    throw err;
  }
}

// ─── IMAGE GENERATION ───
async function generateImage(prompt) {
  removeTyping();
  
  if (!STABILITY_KEY) {
    appendMsg('bot', `🎨 **Image Generation**\n\nTo generate images, please add your **Stability AI API key** in Settings.\n\nGet a free key at [platform.stability.ai](https://platform.stability.ai)\n\n*Your prompt: "${escapeHtml(prompt)}"*`);
    return;
  }

  const skeletonId = 'skel-' + Date.now();
  const row = document.createElement('div');
  row.className = 'msg-row bot';
  row.id = skeletonId;
  row.innerHTML = `<div class="av bot">${waveLogo()}</div><div class="bubble bot"><div class="img-gen-skeleton"></div><div style="font-size:12px;color:var(--text3);margin-top:8px">🎨 Generating your image...</div></div>`;
  document.getElementById('messages').appendChild(row);
  document.getElementById('messages').scrollTop = 99999;

  try {
    const res = await fetch('https://api.stability.ai/v1/generation/stable-diffusion-xl-1024-v1-0/text-to-image', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': `Bearer ${STABILITY_KEY}`
      },
      body: JSON.stringify({
        text_prompts: [{ text: prompt, weight: 1 }, { text: 'blurry, bad quality', weight: -1 }],
        cfg_scale: 7,
        width: 1024,
        height: 1024,
        steps: 30,
        samples: 1
      })
    });

    const skelEl = document.getElementById(skeletonId);
    if (skelEl) skelEl.remove();

    if (!res.ok) throw new Error('Stability API error ' + res.status);
    const data = await res.json();
    const b64 = data.artifacts?.[0]?.base64;
    if (!b64) throw new Error('No image returned');

    const imgSrc = `data:image/png;base64,${b64}`;
    const imgRow = document.createElement('div');
    imgRow.className = 'msg-row bot';
    imgRow.innerHTML = `<div class="av bot">${waveLogo()}</div>
      <div>
        <div class="bubble bot">
          <img src="${imgSrc}" class="gen-img" alt="Generated image"/>
          <div style="font-size:12px;color:var(--text3);margin-top:8px">✨ "${escapeHtml(prompt)}"</div>
        </div>
        <div class="msg-actions">
          <button class="action-btn" onclick="downloadImg('${imgSrc}','wavex-gen.png')">⬇️ Download</button>
        </div>
      </div>`;
    document.getElementById('messages').appendChild(imgRow);
    document.getElementById('messages').scrollTop = 99999;
  } catch(e) {
    const skelEl = document.getElementById(skeletonId);
    if (skelEl) skelEl.remove();
    appendMsg('bot', `⚠️ Image generation failed: ${e.message}`);
  }
}

function downloadImg(src, name) {
  const a = document.createElement('a');
  a.href = src;
  a.download = name;
  a.click();
}

// ─── UI HELPERS ───
function waveLogo() {
  return `<svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M2 14 Q5 8 8 10 Q11 12 14 7 Q17 3 19 5" stroke="white" stroke-width="2" stroke-linecap="round" fill="none"/></svg>`;
}

function hideWelcome() {
  const w = document.getElementById('welcome');
  if (w) w.remove();
}

function formatText(t) {
  return t
    .replace(/```(\w*)\n([\s\S]*?)```/g, (_, lang, code) => `<pre><code>${escapeHtml(code.trim())}</code></pre>`)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/^### (.+)$/gm, '<strong style="font-size:15px">$1</strong>')
    .replace(/^## (.+)$/gm, '<strong style="font-size:16px;display:block;margin:10px 0 4px">$1</strong>')
    .replace(/^# (.+)$/gm, '<strong style="font-size:18px;display:block;margin:12px 0 6px">$1</strong>')
    .replace(/^- (.+)$/gm, '<li>$1</li>')
    .replace(/(<li>.*<\/li>\n?)+/g, m => `<ul>${m}</ul>`)
    .replace(/^\d+\. (.+)$/gm, '<li>$1</li>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" style="color:var(--accent)">$1</a>')
    .replace(/\n\n/g, '<br><br>')
    .replace(/\n/g, '<br>');
}

function escapeHtml(t) {
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
  return t.replace(/[&<>"']/g, c => map[c]);
}

function appendMsg(role, text, addActions = true) {
  const msgs = document.getElementById('messages');
  const row = document.createElement('div');
  row.className = 'msg-row ' + role;
  const av = role === 'bot' ? `<div class="av bot">${waveLogo()}</div>` : `<div class="av user">U</div>`;
  const actions = (role === 'bot' && addActions) ? `<div class="msg-actions">
    <button class="action-btn" onclick="copyText(this, '${escapeHtml(text).replace(/'/g,"\\'")}')">📋 Copy</button>
    <button class="action-btn" onclick="regenerate()">🔄 Regenerate</button>
  </div>` : '';
  row.innerHTML = `${av}<div><div class="bubble ${role}">${formatText(text)}</div>${actions}</div>`;
  msgs.appendChild(row);
  msgs.scrollTop = 99999;
}

function appendMsgWithImages(role, text, images) {
  const msgs = document.getElementById('messages');
  const row = document.createElement('div');
  row.className = 'msg-row ' + role;
  const av = `<div class="av user">U</div>`;
  const imgHtml = images.map(img => `<img src="${img.preview}" class="uploaded-img-preview" alt=""/>`).join('');
  row.innerHTML = `${av}<div><div class="bubble ${role}">${imgHtml}${text ? formatText(text) : ''}</div></div>`;
  msgs.appendChild(row);
  msgs.scrollTop = 99999;
}

function showTyping() {
  const msgs = document.getElementById('messages');
  const row = document.createElement('div');
  row.id = 'typing';
  row.className = 'typing-row';
  row.innerHTML = `<div class="av bot">${waveLogo()}</div><div class="typing-bubble"><div class="typing-dots"><span></span><span></span><span></span></div></div>`;
  msgs.appendChild(row);
  msgs.scrollTop = 99999;
}

function removeTyping() {
  const t = document.getElementById('typing');
  if (t) t.remove();
}

function copyText(btn, text) {
  const decoded = text.replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#039;/g,"'");
  navigator.clipboard.writeText(decoded).then(() => {
    btn.textContent = '✅ Copied!';
    btn.classList.add('copied');
    setTimeout(() => { btn.textContent = '📋 Copy'; btn.classList.remove('copied'); }, 2000);
  });
}

async function regenerate() {
  if (history.length < 2) return;
  history.pop();
  const lastUser = history[history.length - 1];
  const msgs = document.getElementById('messages');
  const rows = msgs.querySelectorAll('.msg-row');
  if (rows.length > 0) rows[rows.length - 1].remove();
  showTyping();
  isLoading = true;
  document.getElementById('sendBtn').disabled = true;
  try {
    const content = lastUser.content;
    const text = typeof content === 'string' ? content : content.find(c => c.type === 'text')?.text || '';
    const imgs = typeof content === 'string' ? [] : content.filter(c => c.type === 'image').map(c => ({ base64: c.source.data, mimeType: c.source.media_type }));
    await chatWithClaude(text, imgs);
  } catch(e) {
    removeTyping();
    appendMsg('bot', `⚠️ Error: ${e.message}`);
  }
  isLoading = false;
  document.getElementById('sendBtn').disabled = false;
}

// ─── SETTINGS ───
function openSettings() {
  document.getElementById('apiKeyInput').value = ANTHROPIC_KEY;
  document.getElementById('stabilityKeyInput').value = STABILITY_KEY;
  document.getElementById('systemPromptInput').value = SYSTEM_PROMPT;
  document.getElementById('settingsModal').classList.add('show');
}

function closeSettings() {
  document.getElementById('settingsModal').classList.remove('show');
}

function closeSettingsOutside(e) {
  if (e.target === document.getElementById('settingsModal')) closeSettings();
}

function saveSettings() {
  ANTHROPIC_KEY = document.getElementById('apiKeyInput').value.trim();
  STABILITY_KEY = document.getElementById('stabilityKeyInput').value.trim();
  SYSTEM_PROMPT = document.getElementById('systemPromptInput').value.trim() || DEFAULT_SYSTEM;
  
  localStorage.setItem('wavex_key', ANTHROPIC_KEY);
  localStorage.setItem('wavex_stability', STABILITY_KEY);
  localStorage.setItem('wavex_system', SYSTEM_PROMPT);
  
  closeSettings();
  showToast('✅ Settings saved!');
}

// ─── TOAST ───
function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2600);
}
