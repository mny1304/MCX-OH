// ۱. مدیریت زبان آنی
let currentLang = "en";
const langToggle = document.getElementById("lang-toggle");
const langLabel = document.getElementById("lang-label");

function applyLanguage(lang) {
  currentLang = lang;
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "fa" ? "rtl" : "ltr";
  langLabel.textContent = lang === "en" ? "FA" : "EN";

  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (translations[lang][key]) el.textContent = translations[lang][key];
  });

  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    const key = el.getAttribute("data-i18n-placeholder");
    if (translations[lang][key]) el.placeholder = translations[lang][key];
  });

  renderDirectory();
}

langToggle.addEventListener("click", () => {
  applyLanguage(currentLang === "en" ? "fa" : "en");
});

// ۲. منوی ۹ نقطه‌ای و ناوبری تب‌ها
const ecoToggle = document.getElementById("eco-toggle");
const ecoMenu = document.getElementById("eco-menu");

ecoToggle.addEventListener("click", (e) => {
  e.stopPropagation();
  ecoMenu.classList.toggle("hidden");
});

document.addEventListener("click", (e) => {
  if (!ecoMenu.contains(e.target) && e.target !== ecoToggle) {
    ecoMenu.classList.add("hidden");
  }
});

function switchTab(tabId) {
  document.querySelectorAll(".nav-btn").forEach((b) => {
    b.classList.toggle("active", b.getAttribute("data-tab") === tabId);
  });
  document.querySelectorAll(".hub-panel").forEach((p) => {
    p.classList.toggle("hidden", p.id !== tabId);
  });
}

document.querySelectorAll(".nav-btn").forEach((btn) => {
  btn.addEventListener("click", () => switchTab(btn.getAttribute("data-tab")));
});

// ۳. موتور چت چندمدلی با حافظه LocalStorage
const chatBox = document.getElementById("chat-messages");
const chatInput = document.getElementById("chat-input");
const sendChatBtn = document.getElementById("send-chat-btn");
const modelSelect = document.getElementById("chat-model-select");

let chatHistory = JSON.parse(localStorage.getItem("mcx_omni_chat") || "[]");

function renderChat() {
  chatBox.innerHTML = "";
  if (chatHistory.length === 0) {
    appendBubble("ai", "MCX SYSTEM", translations[currentLang].welcome_msg, false);
    return;
  }
  chatHistory.forEach((m) => appendBubble(m.role, m.sender, m.text, false));
}

function appendBubble(role, sender, text, save = true) {
  const div = document.createElement("div");
  div.className = `msg ${role}`;
  div.innerHTML = `<div class="msg-meta">${sender}</div><div></div>`;
  div.querySelector("div:last-child").textContent = text;
  chatBox.appendChild(div);
  chatBox.scrollTop = chatBox.scrollHeight;

  if (save) {
    chatHistory.push({ role, sender, text });
    localStorage.setItem("mcx_omni_chat", JSON.stringify(chatHistory.slice(-30)));
  }
  return div.querySelector("div:last-child");
}

async function handleSendChat() {
  const prompt = chatInput.value.trim();
  if (!prompt) return;

  const model = modelSelect.value;
  chatInput.value = "";
  appendBubble("user", "YOU", prompt, true);
  const aiContentEl = appendBubble("ai", `MCX // ${model.toUpperCase()}`, "⚡ Thinking...", false);

  try {
    const url = `https://text.pollinations.ai/${encodeURIComponent(prompt)}?model=${encodeURIComponent(model)}&seed=${Math.floor(Math.random() * 99999)}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("Busy");
    const reply = (await res.text()).trim();
    aiContentEl.textContent = reply;
    chatHistory.push({ role: "ai", sender: `MCX // ${model.toUpperCase()}`, text: reply });
    localStorage.setItem("mcx_omni_chat", JSON.stringify(chatHistory.slice(-30)));
  } catch (e) {
    aiContentEl.textContent = "⚠️ Neural node busy. Tap send again to reroute.";
  }
}

sendChatBtn.addEventListener("click", handleSendChat);
chatInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    handleSendChat();
  }
});

document.getElementById("clear-chat-btn").addEventListener("click", () => {
  chatHistory = [];
  localStorage.removeItem("mcx_omni_chat");
  renderChat();
});

// ۴. استودیو تصویرسازی نامحدود
const createImgBtn = document.getElementById("create-img-btn");
const imgPrompt = document.getElementById("img-prompt");
const imgModel = document.getElementById("img-model");
const imgRatio = document.getElementById("img-ratio");
const imgStatus = document.getElementById("img-status");
const generatedImg = document.getElementById("generated-img");
const imgActions = document.getElementById("img-actions");
const downloadImgBtn = document.getElementById("download-img-btn");

createImgBtn.addEventListener("click", () => {
  const prompt = imgPrompt.value.trim();
  if (!prompt) return;

  const [w, h] = imgRatio.value.split("x");
  generatedImg.classList.add("hidden");
  imgActions.classList.add("hidden");
  imgStatus.classList.remove("hidden");
  imgStatus.textContent = translations[currentLang].img_loading;

  const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?model=${imgModel.value}&width=${w}&height=${h}&nologo=true&seed=${Math.floor(Math.random() * 100000)}`;

  generatedImg.onload = () => {
    imgStatus.classList.add("hidden");
    generatedImg.classList.remove("hidden");
    imgActions.classList.remove("hidden");
    downloadImgBtn.href = url;
  };
  generatedImg.onerror = () => {
    imgStatus.textContent = "⚠️ Vision node busy. Try again.";
  };
  generatedImg.src = url;
});

// انتقال تصویر ساخته‌شده به استودیو ویدیو
document.getElementById("send-to-video-btn").addEventListener("click", () => {
  if (generatedImg.src) {
    activeVideoImage = generatedImg;
    switchTab("tab-video");
  }
});

// ۵. استودیو ویدیو و انیمیت سینمایی بدون سرور (Canvas + MediaRecorder)
const motionCanvas = document.getElementById("motion-canvas");
const mCtx = motionCanvas.getContext("2d");
const motionEffect = document.getElementById("motion-effect");
const recordVideoBtn = document.getElementById("record-video-btn");
const videoDownloadArea = document.getElementById("video-download-area");
const downloadVideoLink = document.getElementById("download-video-link");

let activeVideoImage = null;
const motionParticles = Array.from({ length: 45 }, () => ({
  x: Math.random() * 540,
  y: Math.random() * 540,
  r: Math.random() * 2.5 + 1,
  vy: -(Math.random() * 1.2 + 0.4),
  c: Math.random() > 0.5 ? "#00C8FF" : "#6A00FF"
}));

document.getElementById("video-img-upload").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const img = new Image();
  img.onload = () => {
    activeVideoImage = img;
  };
  img.src = URL.createObjectURL(file);
});

function drawMotionFrame(t) {
  const w = motionCanvas.width;
  const h = motionCanvas.height;
  mCtx.fillStyle = "#04060B";
  mCtx.fillRect(0, 0, w, h);

  const effect = motionEffect.value;

  if (activeVideoImage) {
    mCtx.save();
    let scale = 1;
    let offsetX = 0;
    let offsetY = 0;

    if (effect === "zoom") {
      scale = 1 + (Math.sin(t * 1.2) * 0.08 + 0.08);
    } else if (effect === "pulse") {
      scale = 1.05 + Math.sin(t * 6) * 0.03;
      offsetX = Math.sin(t * 18) * 4;
    } else if (effect === "orbit") {
      scale = 1.12;
      offsetX = Math.cos(t * 2) * 18;
      offsetY = Math.sin(t * 2) * 18;
    }

    mCtx.translate(w / 2 + offsetX, h / 2 + offsetY);
    mCtx.scale(scale, scale);
    mCtx.drawImage(activeVideoImage, -w / 2, -h / 2, w, h);
    mCtx.restore();
  } else {
    // پس‌زمینه پیش‌فرض سایبرپانک وقتی هنوز عکسی انتخاب نشده
    const grad = mCtx.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, 260);
    grad.addColorStop(0, "rgba(0, 200, 255, 0.35)");
    grad.addColorStop(0.6, "rgba(106, 0, 255, 0.2)");
    grad.addColorStop(1, "rgba(0, 0, 0, 0)");
    mCtx.fillStyle = grad;
    mCtx.fillRect(0, 0, w, h);

    mCtx.fillStyle = "#FFFFFF";
    mCtx.font = "bold 24px Orbitron, sans-serif";
    mCtx.textAlign = "center";
    mCtx.fillText("MCX MOTION STUDIO", w / 2, h / 2);
  }

  // ذرات نوری شناور روی ویدیو
  motionParticles.forEach((p) => {
    p.y += p.vy;
    if (p.y < 0) p.y = h;
    mCtx.beginPath();
    mCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    mCtx.fillStyle = p.c;
    mCtx.fill();
  });

  // واترمارک ظریف MCX
  mCtx.fillStyle = "rgba(255,255,255,0.55)";
  mCtx.font = "bold 12px Orbitron, sans-serif";
  mCtx.textAlign = "right";
  mCtx.fillText("MCX // M.N.Y. 1304", w - 16, h - 16);
}

let animStart = performance.now();
function animateMotionLoop(now) {
  drawMotionFrame((now - animStart) / 1000);
  requestAnimationFrame(animateMotionLoop);
}
requestAnimationFrame(animateMotionLoop);

recordVideoBtn.addEventListener("click", () => {
  if (typeof MediaRecorder === "undefined") {
    alert("Your browser does not support direct video recording.");
    return;
  }
  const stream = motionCanvas.captureStream(30);
  const recorder = new MediaRecorder(stream, { mimeType: "video/webm" });
  const chunks = [];

  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  recorder.onstop = () => {
    const blob = new Blob(chunks, { type: "video/webm" });
    downloadVideoLink.href = URL.createObjectURL(blob);
    videoDownloadArea.classList.remove("hidden");
    recordVideoBtn.textContent = translations[currentLang].btn_record;
    recordVideoBtn.disabled = false;
  };

  videoDownloadArea.classList.add("hidden");
  recordVideoBtn.disabled = true;
  recordVideoBtn.textContent = translations[currentLang].btn_recording;
  recorder.start();

  setTimeout(() => {
    recorder.stop();
  }, 5000);
});

// ۶. استودیو صوت و گویندگی هوشمند (TTS)
const generateVoiceBtn = document.getElementById("generate-voice-btn");
const ttsText = document.getElementById("tts-text");
const ttsVoice = document.getElementById("tts-voice");
const audioOutputBox = document.getElementById("audio-output-box");
const ttsPlayer = document.getElementById("tts-player");

generateVoiceBtn.addEventListener("click", () => {
  const text = ttsText.value.trim();
  if (!text) return;

  const voice = ttsVoice.value;
  const audioUrl = `https://text.pollinations.ai/${encodeURIComponent(text)}?model=openai-audio&voice=${voice}`;
  ttsPlayer.src = audioUrl;
  audioOutputBox.classList.remove("hidden");
  ttsPlayer.play().catch(() => {});
});

// ۷. جعبه‌ابزار تک‌کلیکی و دایرکتوری سطوح AI
const toolPrompts = {
  prompt_enhancer: "Act as an elite AI prompt engineer. Upgrade my next idea into a detailed, cinematic, high-precision prompt: ",
  code_debugger: "Act as a senior software architect. Find any bugs, optimize performance, and provide clean code for: ",
  viral_hook: "Write 5 high-retention, viral X (Twitter) and YouTube Shorts hooks about: ",
  summarizer: "Summarize the following text into 4 sharp, concrete bullet points: "
};

document.querySelectorAll(".tool-card").forEach((card) => {
  card.addEventListener("click", () => {
    const toolKey = card.getAttribute("data-tool");
    switchTab("tab-chat");
    chatInput.value = toolPrompts[toolKey];
    chatInput.focus();
  });
});

function renderDirectory() {
  const container = document.getElementById("ai-directory-list");
  container.innerHTML = aiDirectory[currentLang]
    .map(
      (item) => `
      <div class="dir-item">
        <h4>${item.title}</h4>
        <p>${item.desc}</p>
      </div>`
    )
    .join("");
}

// ۸. ثبت Service Worker و دکمه نصب PWA
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}

let deferredPrompt;
const installPwaBtn = document.getElementById("install-pwa-btn");

window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredPrompt = e;
  installPwaBtn.classList.remove("hidden");
});

installPwaBtn.addEventListener("click", async () => {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  await deferredPrompt.userChoice;
  deferredPrompt = null;
  installPwaBtn.classList.add("hidden");
});

applyLanguage("en");
renderChat();
