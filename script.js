const STORAGE_KEYS = {
  HISTORY: "cubix_history_v1",
  USER: "cubix_user_v1",
  PREFS: "cubix_prefs_v1"
};

const defaultHistory = [
  {
    id: "h1",
    title: "My Portfolio Link",
    category: "URL",
    actionType: "Create",
    dateLabel: "Dec 2 , 2026",
    payload: "https://cubixapp.com/portfolio",
    hasDownload: false
  },
  {
    id: "h2",
    title: "Office Wi-Fi Network",
    category: "Wi-Fi",
    actionType: "Create",
    dateLabel: "Nov 30 , 2026",
    payload: "WIFI:T:WPA;S:HOME_HOT_NETWORK;P:strongP@ssword123;;",
    hasDownload: true
  },
  {
    id: "h3",
    title: "Business Contact Card",
    category: "Contact",
    actionType: "Scan",
    dateLabel: "Nov 28 , 2026",
    payload: "BEGIN:VCARD\nVERSION:3.0\nN:Garboni;Daniela\nTEL:+1 (555) 123-4567\nEMAIL:d.garboni@gmail.com\nADR:123 Business Ave,Suite 456,city,ST 12345\nEND:VCARD",
    hasDownload: false
  },
  {
    id: "h4",
    title: "Invoice Document Scan",
    category: "File",
    actionType: "Scan",
    dateLabel: "Nov 25 , 2026",
    payload: "document_scan.pdf",
    hasDownload: false
  }
];

const defaultUser = {
  fullName: "Nadia Hassan",
  username: "@nadia_cubix",
  email: "nadia.hassan@cubixapp.com",
  phone: "+1 (555) 123-4567",
  password: "Password123!"
};

const defaultPrefs = {
  qrColorTheme: "Default Blue",
  qrDarkColor: "#1e29c4",
  sound: true,
  vibration: true
};

let state = {
  currentScreen: "screen-splash",
  createType: "Social Media",
  socialPlatform: "Facebook",
  wifiSec: "WPA/WPA2",
  selectedFileName: "Document_scan.Pdf",
  historyChip: "All",
  historyCategoryFilter: "All",
  currentResult: null,
  html5QrCode: null,
  history: loadJson(STORAGE_KEYS.HISTORY, defaultHistory),
  user: loadJson(STORAGE_KEYS.USER, defaultUser),
  prefs: loadJson(STORAGE_KEYS.PREFS, defaultPrefs)
};

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

function showToast(msg) {
  const el = document.getElementById("toast-banner");
  if (!el) return;
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => el.classList.remove("show"), 2300);
}

function toggleInputVisibility(inputId) {
  const inp = document.getElementById(inputId);
  if (inp) inp.type = inp.type === "password" ? "text" : "password";
}

function navigateTo(screenId) {
  if (state.currentScreen === "screen-scan" && screenId !== "screen-scan") {
    stopCameraScanner();
  }

  document.querySelectorAll(".screen").forEach((s) => s.classList.remove("active"));
  const target = document.getElementById(screenId);
  if (target) target.classList.add("active");
  state.currentScreen = screenId;

  const mainNavScreens = ["screen-create", "screen-scan", "screen-history", "screen-settings"];
  const bottomNav = document.getElementById("bottom-nav");
  if (bottomNav) {
    bottomNav.classList.toggle("visible", mainNavScreens.includes(screenId));
  }

  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.nav === screenId);
  });

  if (screenId === "screen-onboarding-4") {
    renderQrInto(document.getElementById("onboarding-qr-box"), "https://cubixapp.com/start", "#1e29c4", 136);
  }
  if (screenId === "screen-create") updateLiveQR();
  if (screenId === "screen-history") renderHistoryList();
  if (screenId === "screen-account") syncAccountView();
  if (screenId === "screen-edit-profile") syncEditProfileForm();
  if (screenId === "screen-scan") renderSampleScannerQR();
}

function buildFallbackQrSvg(size = 136, darkColor = "#1e29c4") {
  return `
    <svg width="${size}" height="${size}" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" style="display:block;">
      <rect x="6" y="6" width="34" height="34" rx="5" stroke="#00b8e6" stroke-width="8"/>
      <rect x="17" y="17" width="12" height="12" rx="2" fill="#111827"/>

      <rect x="80" y="6" width="34" height="34" rx="5" stroke="${darkColor}" stroke-width="8"/>
      <rect x="91" y="17" width="12" height="12" rx="2" fill="#111827"/>

      <rect x="6" y="80" width="34" height="34" rx="5" stroke="${darkColor}" stroke-width="8"/>
      <rect x="17" y="91" width="12" height="12" rx="2" fill="#00b8e6"/>

      <rect x="50" y="12" width="10" height="10" rx="2" fill="${darkColor}"/>
      <rect x="50" y="28" width="10" height="18" rx="2" fill="#00b8e6"/>
      <rect x="14" y="50" width="22" height="10" rx="2" fill="${darkColor}"/>
      <rect x="46" y="50" width="28" height="12" rx="2" fill="#00b8e6"/>
      <rect x="84" y="50" width="22" height="10" rx="2" fill="${darkColor}"/>
      <rect x="50" y="70" width="12" height="18" rx="2" fill="${darkColor}"/>
      <rect x="70" y="70" width="14" height="10" rx="2" fill="#00b8e6"/>
      <rect x="92" y="70" width="14" height="14" rx="2" fill="#111827"/>
      <rect x="50" y="96" width="24" height="12" rx="2" fill="#111827"/>
      <rect x="82" y="92" width="24" height="16" rx="2" fill="${darkColor}"/>
    </svg>
  `;
}

function renderQrInto(container, text, darkColor = "#1e29c4", size = 110) {
  if (!container) return;
  container.innerHTML = "";
  if (typeof QRCode !== "undefined") {
    QRCode.toCanvas(
      text || "https://cubixapp.com",
      {
        width: size,
        margin: 1,
        color: { dark: darkColor, light: "#ffffff" }
      },
      (err, canvas) => {
        if (!err && canvas) {
          container.innerHTML = "";
          container.appendChild(canvas);
        } else {
          container.innerHTML = buildFallbackQrSvg(size, darkColor);
        }
      }
    );
  } else {
    container.innerHTML = buildFallbackQrSvg(size, darkColor);
  }
}

function setCreateType(type) {
  state.createType = type;
  document.querySelectorAll(".type-pill").forEach((pill) => {
    pill.classList.toggle("active", pill.dataset.type === type);
  });
  document.getElementById("form-social").style.display = type === "Social Media" ? "block" : "none";
  document.getElementById("form-url").style.display = type === "URL" ? "block" : "none";
  document.getElementById("form-wifi").style.display = type === "Wi-Fi" ? "block" : "none";
  document.getElementById("form-contact").style.display = type === "Contact" ? "block" : "none";
  document.getElementById("form-file").style.display = type === "File" ? "block" : "none";
  updateLiveQR();
}

function selectSocialPlatform(platform) {
  state.socialPlatform = platform;
  document.querySelectorAll(".social-icon-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.platform === platform);
  });
  const inp = document.getElementById("social-input");
  const map = {
    Facebook: "facebook.com/cubixapp",
    TikTok: "tiktok.com/cubixapp",
    Instagram: "instagram.com/cubixapp",
    Twitter: "twitter.com/cubixapp",
    LinkedIn: "linkedin.com/cubixapp",
    YouTube: "youtube.com/cubixapp"
  };
  if (inp && map[platform]) inp.value = map[platform];
  updateLiveQR();
}

function setWifiSec(sec) {
  state.wifiSec = sec;
  document.querySelectorAll(".sec-pill").forEach((p) => {
    p.classList.toggle("active", p.dataset.sec === sec);
  });
  updateLiveQR();
}

function handleFileSelected(input) {
  if (input.files && input.files[0]) {
    state.selectedFileName = input.files[0].name;
    document.getElementById("selected-file-name").textContent = state.selectedFileName;
    updateLiveQR();
  }
}

function buildCurrentQrPayload() {
  if (state.createType === "URL") {
    return document.getElementById("url-input").value.trim() || "https://example.com";
  }
  if (state.createType === "Wi-Fi") {
    const ssid = document.getElementById("wifi-ssid").value.trim() || "HOME_HOT_NETWORK";
    const pass = document.getElementById("wifi-pass").value || "strongP@ssword123";
    return `WIFI:T:${state.wifiSec};S:${ssid};P:${pass};;`;
  }
  if (state.createType === "Contact") {
    const name = document.getElementById("contact-name").value.trim() || "Daniela Garboni";
    const phone = document.getElementById("contact-phone").value.trim() || "+1 (555) 123-4567";
    return `BEGIN:VCARD\nVERSION:3.0\nFN:${name}\nTEL:${phone}\nEND:VCARD`;
  }
  if (state.createType === "File") {
    return `cubix-file://${encodeURIComponent(state.selectedFileName)}`;
  }
  const handle = document.getElementById("social-input").value.trim() || `${state.socialPlatform.toLowerCase()}.com/cubixapp`;
  return handle.startsWith("http") ? handle : `https://${handle}`;
}

function updateLiveQR() {
  const payload = buildCurrentQrPayload();
  renderQrInto(document.getElementById("live-qr-container"), payload, state.prefs.qrDarkColor, 110);
}

function downloadCurrentLiveQR() {
  const canvas = document.querySelector("#live-qr-container canvas");
  if (!canvas) {
    showToast("QR preview ready");
    return;
  }
  const link = document.createElement("a");
  link.download = `cubix-${state.createType.toLowerCase().replace(/\s+/g, "-")}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
  showToast("QR PNG downloaded");
}

function generateAndSaveQR() {
  const payload = buildCurrentQrPayload();
  let title = payload;
  if (state.createType === "Wi-Fi") {
    title = document.getElementById("wifi-ssid").value.trim() || "Office Wi-Fi Network";
  } else if (state.createType === "Contact") {
    title = document.getElementById("contact-name").value.trim() || "Contact QR";
  } else if (state.createType === "File") {
    title = state.selectedFileName;
  } else if (state.createType === "Social Media") {
    title = `${state.socialPlatform} QR`;
  }

  const item = {
    id: "qr_" + Date.now(),
    title,
    category: state.createType,
    actionType: "Create",
    dateLabel: "Dec 16 , 2026",
    payload,
    hasDownload: true
  };

  state.history.unshift(item);
  saveJson(STORAGE_KEYS.HISTORY, state.history);
  updateLiveQR();
  showToast("QR Code generated & saved to History");
}

function renderSampleScannerQR() {
  renderQrInto(document.getElementById("sample-scan-target"), "https://example.com", "#00b8e6", 140);
}

function setScanMode(mode) {
  document.querySelectorAll(".scan-mode-btn").forEach((b) => {
    b.classList.toggle("active", b.textContent.trim() === mode);
  });
  if (mode === "Scan") {
    document.getElementById("scan-hint-label").textContent = "Point Camera at QR to Scan";
    startCameraScanner();
  } else if (mode === "My QRs") {
    stopCameraScanner();
    navigateTo("screen-history");
  } else if (mode === "Import") {
    stopCameraScanner();
    document.getElementById("import-qr-file").click();
  }
}

function startCameraScanner() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof Html5Qrcode === "undefined") {
    return;
  }
  const readerEl = document.getElementById("camera-reader");
  readerEl.style.display = "block";
  document.getElementById("sample-scan-target").style.display = "none";

  if (!state.html5QrCode) {
    state.html5QrCode = new Html5Qrcode("camera-reader");
  }
  state.html5QrCode
    .start(
      { facingMode: "environment" },
      { fps: 10, qrbox: { width: 150, height: 150 } },
      (decodedText) => {
        stopCameraScanner();
        openScannedPayload(decodedText);
      },
      () => {}
    )
    .catch(() => {
      readerEl.style.display = "none";
      document.getElementById("sample-scan-target").style.display = "flex";
    });
}

function stopCameraScanner() {
  if (state.html5QrCode && state.html5QrCode.isScanning) {
    state.html5QrCode.stop().catch(() => {});
  }
  const readerEl = document.getElementById("camera-reader");
  if (readerEl) readerEl.style.display = "none";
  const sampleEl = document.getElementById("sample-scan-target");
  if (sampleEl) sampleEl.style.display = "flex";
}

function handleImportQRImage(input) {
  if (!input.files || !input.files[0]) return;
  const file = input.files[0];
  if (typeof Html5Qrcode !== "undefined") {
    const tempScanner = new Html5Qrcode("camera-reader");
    tempScanner
      .scanFile(file, true)
      .then((decodedText) => openScannedPayload(decodedText))
      .catch(() => simulateScanResult("file", file.name));
  } else {
    simulateScanResult("file", file.name);
  }
}

function openScannedPayload(rawText) {
  if (rawText.startsWith("WIFI:")) {
    simulateScanResult("wifi");
  } else if (rawText.includes("VCARD")) {
    simulateScanResult("contact");
  } else if (rawText.includes("facebook.com")) {
    simulateScanResult("social", "Facebook");
  } else if (rawText.includes("tiktok.com")) {
    simulateScanResult("social", "TikTok");
  } else if (rawText.includes("instagram.com")) {
    simulateScanResult("social", "Instagram");
  } else if (rawText.includes("twitter.com") || rawText.includes("x.com")) {
    simulateScanResult("social", "Twitter");
  } else if (rawText.includes("linkedin.com")) {
    simulateScanResult("social", "LinkedIn");
  } else if (rawText.includes("youtube.com")) {
    simulateScanResult("social", "YouTube");
  } else {
    simulateScanResult("url", rawText);
  }
}

function simulateScanResult(kind, customVal = "") {
  const card = document.getElementById("res-detail-card");
  const primaryBtn = document.getElementById("res-primary-btn");
  const secondaryBtn = document.getElementById("res-secondary-btn");

  if (kind === "wifi") {
    state.currentResult = {
      scannedAt: "11/15/2026 2:14 PM",
      type: "Wi-Fi",
      content: "HOME_HOT_NETWORK",
      title: "HOME_HOT_NETWORK",
      copyText: "strongP@ssword123",
      linkUrl: ""
    };
    card.innerHTML = `
      <div style="text-align:center;font-size:38px;color:#1e29c4;margin-bottom:10px;">📶</div>
      <div style="font-size:16px;margin-bottom:6px;"><strong>Network:</strong> HOME_HOT_NETWORK</div>
      <div style="font-size:16px;margin-bottom:6px;"><strong>Security:</strong> WPA/WPA2</div>
      <div style="font-size:16px;"><strong>Password:</strong> strongP@ssword123</div>
    `;
    primaryBtn.textContent = "Connect to Network";
    secondaryBtn.textContent = "Copy Password";
  } else if (kind === "contact") {
    state.currentResult = {
      scannedAt: "11/15/2026 2:18 PM",
      type: "Contact",
      content: "(vCard)",
      title: "Daniela Garboni",
      copyText: "BEGIN:VCARD\nFN:Daniela Garboni\nTEL:+1 (555) 123-4567\nEMAIL:d.garboni@gmail.com\nEND:VCARD",
      linkUrl: ""
    };
    card.innerHTML = `
      <div style="text-align:center;font-size:44px;color:#1e29c4;margin-bottom:8px;">👤</div>
      <div style="font-size:16px;margin-bottom:6px;"><strong>Name:</strong> Daniela Garboni</div>
      <div style="font-size:16px;margin-bottom:6px;"><strong>Phone:</strong> +1 (555) 123-4567</div>
      <div style="font-size:16px;margin-bottom:6px;"><strong>Email:</strong> d.garboni@gmail.com</div>
      <div style="font-size:16px;"><strong>Address:</strong> 123 Business Ave, Suite 456, City, ST 12345</div>
    `;
    primaryBtn.textContent = "Add to Contacts";
    secondaryBtn.textContent = "Copy vCard";
  } else if (kind === "file") {
    const fname = customVal || "document_scan.pdf";
    state.currentResult = {
      scannedAt: "11/15/2026 2:30 PM",
      type: "File",
      content: fname,
      title: fname,
      copyText: fname,
      linkUrl: ""
    };
    card.innerHTML = `
      <div style="text-align:center;font-size:42px;color:#1e29c4;margin-bottom:10px;">📄</div>
      <div style="font-size:16px;margin-bottom:6px;"><strong>File Name:</strong> ${fname}</div>
      <div style="font-size:16px;margin-bottom:6px;"><strong>File Size:</strong> 2.4 MB</div>
      <div style="font-size:16px;margin-bottom:6px;"><strong>File Type:</strong> PDF Document</div>
      <div style="font-size:16px;"><strong>Location:</strong> Internal Storage &gt; Documents</div>
    `;
    primaryBtn.textContent = "View File";
    secondaryBtn.textContent = "Share File";
  } else if (kind === "social") {
    const platform = customVal || "Facebook";
    const profiles = {
      Facebook: {
        icon: "f",
        color: "#1877f2",
        content: "Facebook Profile",
        metaExtra: `<div><strong>Page Name:</strong> Cubix App</div><div><strong>Username:</strong> @cubix.qr.app</div><div><strong>Likes:</strong> 5.2 K</div>`,
        bio: "The ultimate QR Code & Barcode solution. Create, scan, and manage all your codes with ease.",
        cta: "View Profile on Facebook",
        secBtn: "Share Profile",
        url: "https://facebook.com/cubixapp"
      },
      TikTok: {
        icon: "♪",
        color: "#111827",
        content: "TikTok Profile",
        metaExtra: `<div><strong>Page Name:</strong> @Cubix.app</div><div><strong>Username:</strong> @cubix.app</div><div><strong>Followers:</strong> 8.9 K</div>`,
        bio: "The ultimate QR Code & Barcode solution. Create, scan, and manage with Cubix.",
        cta: "View Profile on TikTok",
        secBtn: "Share Profile",
        url: "https://tiktok.com/cubixapp"
      },
      Instagram: {
        icon: "📷",
        color: "#e1306c",
        content: "Instagram Profile",
        metaExtra: `<div><strong>Page Name:</strong> @Cubix.app</div><div><strong>Username:</strong> @cubix.app</div><div><strong>Followers:</strong> 8.9 K</div>`,
        bio: "Official QR Code & Barcode Scanner app for all platforms.",
        cta: "View Profile on Instagram",
        secBtn: "Share Profile",
        url: "https://instagram.com/cubixapp"
      },
      Twitter: {
        icon: "🐦",
        color: "#1da1f2",
        content: "Twitter Profile",
        metaExtra: `<div><strong>Username:</strong> @cubix.app</div><div><strong>Followers:</strong> 21.3 K</div>`,
        bio: "The ultimate QR & Barcode solution. Fast, reliable, and easy to use.",
        cta: "View Profile on Twitter",
        secBtn: "Share Profile",
        url: "https://twitter.com/cubixapp"
      },
      LinkedIn: {
        icon: "in",
        color: "#0a66c2",
        content: "LinkedIn Profile",
        metaExtra: `<div><strong>Name:</strong> Cubix Technologies</div><div><strong>Handle:</strong> cubix-technologies</div><div><strong>Followers:</strong> 1,524</div>`,
        bio: "The ultimate QR & Barcode solution for businesses.",
        cta: "View Profile on LinkedIn",
        secBtn: "Share Profile",
        url: "https://linkedin.com/cubixapp"
      },
      YouTube: {
        icon: "▶",
        color: "#ff0000",
        content: "YouTube Channel",
        metaExtra: `<div><strong>Channel Name:</strong> Cubix App</div><div><strong>Handle:</strong> @cubixApp-official</div><div><strong>Followers:</strong> 54.8K</div>`,
        bio: "The official channel for Cubix QR Codes & Barcode tools.",
        cta: "View Channel on YouTube",
        secBtn: "Share Channel",
        url: "https://youtube.com/cubixapp"
      }
    };
    const p = profiles[platform] || profiles.Facebook;
    state.currentResult = {
      scannedAt: "11/15/2026 2:40 PM",
      type: "Social Media",
      content: p.content,
      title: `${platform} Profile`,
      copyText: p.url,
      linkUrl: p.url
    };
    card.innerHTML = `
      <div style="text-align:center;font-size:34px;font-weight:800;color:${p.color};margin-bottom:10px;">${p.icon}</div>
      <div style="font-size:16px;margin-bottom:6px;"><strong>Platform:</strong> ${platform}</div>
      <div style="font-size:15px;line-height:1.45;">${p.metaExtra}</div>
      <div style="font-size:15px;margin-top:6px;line-height:1.35;"><strong>Bio:</strong> ${p.bio}</div>
    `;
    primaryBtn.textContent = p.cta;
    secondaryBtn.textContent = p.secBtn;
  } else {
    const urlVal = customVal || "https://example.com";
    state.currentResult = {
      scannedAt: "11/15/2026 2:30 PM",
      type: "URL",
      content: urlVal,
      title: "Cubix App Website",
      copyText: urlVal,
      linkUrl: urlVal.startsWith("http") ? urlVal : `https://${urlVal}`
    };
    card.innerHTML = `
      <div style="display:flex;align-items:center;gap:14px;">
        <div style="width:74px;height:74px;border:2px solid #1e29c4;border-radius:14px;display:flex;align-items:center;justify-content:center;font-size:34px;color:#00b8e6;flex-shrink:0;">🌐</div>
        <div>
          <div style="font-size:18px;font-weight:700;margin-bottom:4px;">Cubix App Website</div>
          <div style="font-size:15px;color:#111827;">${urlVal}</div>
        </div>
      </div>
    `;
    primaryBtn.textContent = "Open Link";
    secondaryBtn.textContent = "Copy URL";
  }

  document.getElementById("res-scanned-at").textContent = state.currentResult.scannedAt;
  document.getElementById("res-type").textContent = state.currentResult.type;
  document.getElementById("res-content").textContent = state.currentResult.content;
  navigateTo("screen-scan-result");
}

function handleResultPrimaryAction() {
  if (!state.currentResult) return;
  if (state.currentResult.linkUrl) {
    window.open(state.currentResult.linkUrl, "_blank", "noopener");
  } else {
    showToast(`${document.getElementById("res-primary-btn").textContent} completed`);
  }
}

function handleResultSecondaryAction() {
  if (!state.currentResult) return;
  navigator.clipboard?.writeText(state.currentResult.copyText || "").catch(() => {});
  showToast("Copied to clipboard");
}

function saveCurrentResultToHistory() {
  if (!state.currentResult) return;
  state.history.unshift({
    id: "scan_" + Date.now(),
    title: state.currentResult.title,
    category: state.currentResult.type,
    actionType: "Scan",
    dateLabel: "Dec 16 , 2026",
    payload: state.currentResult.copyText,
    hasDownload: false
  });
  saveJson(STORAGE_KEYS.HISTORY, state.history);
  showToast("Saved To History");
}

function setHistoryChip(chip) {
  state.historyChip = chip;
  document.querySelectorAll(".filter-chip").forEach((c) => {
    c.classList.toggle("active", c.dataset.chip === chip);
  });
  renderHistoryList();
}

function cycleHistoryTypeFilter() {
  const order = ["All", "URL", "Wi-Fi", "Contact", "File", "Social Media"];
  const next = order[(order.indexOf(state.historyCategoryFilter) + 1) % order.length];
  state.historyCategoryFilter = next;
  showToast(`Type filter: ${next}`);
  renderHistoryList();
}

function renderHistoryList() {
  const q = (document.getElementById("history-search-input")?.value || "").toLowerCase().trim();
  const container = document.getElementById("history-items-container");
  if (!container) return;
  const filtered = state.history.filter((item) => {
    const chipOk = state.historyChip === "All" || item.actionType === state.historyChip;
    const catOk = state.historyCategoryFilter === "All" || item.category === state.historyCategoryFilter;
    const searchOk = !q || item.title.toLowerCase().includes(q) || item.category.toLowerCase().includes(q);
    return chipOk && catOk && searchOk;
  });

  container.innerHTML = "";
  if (filtered.length === 0) {
    container.innerHTML = `<div class="card" style="text-align:center;color:#7c8494;">No saved QR codes match your filter.</div>`;
    return;
  }

  filtered.forEach((item, idx) => {
    const card = document.createElement("div");
    card.className = "history-item-card";

    const left = document.createElement("div");
    left.className = "history-item-left";
    left.onclick = () => showToast(`${item.title} (${item.category})`);

    const qrThumb = document.createElement("div");
    qrThumb.style.width = "54px";
    qrThumb.style.height = "54px";
    qrThumb.style.flexShrink = "0";
    renderQrInto(qrThumb, item.payload, state.prefs.qrDarkColor, 54);

    const info = document.createElement("div");
    info.innerHTML = `
      <div class="history-item-title">${item.title}</div>
      <div class="history-item-sub">${item.category} . ${item.dateLabel}</div>
    `;

    left.appendChild(qrThumb);
    left.appendChild(info);

    const rightAction = document.createElement("button");
    rightAction.type = "button";
    rightAction.style.background = "none";
    rightAction.style.border = "none";
    rightAction.style.cursor = "pointer";
    rightAction.style.fontSize = "18px";
    rightAction.style.fontWeight = "700";
    rightAction.style.padding = "4px 8px";
    rightAction.style.letterSpacing = "1.5px";
    rightAction.textContent = "•••";
    rightAction.onclick = () => {
      state.history.splice(idx, 1);
      saveJson(STORAGE_KEYS.HISTORY, state.history);
      renderHistoryList();
      showToast(`Removed ${item.title} from History`);
    };

    card.appendChild(left);
    card.appendChild(rightAction);
    container.appendChild(card);
  });
}

function handleAuthSubmit(emailInputId, nextScreen) {
  const email = document.getElementById(emailInputId).value.trim();
  if (email) {
    state.user.email = email;
    saveJson(STORAGE_KEYS.USER, state.user);
  }
  navigateTo(nextScreen);
}

function handleSignUp() {
  const name = document.getElementById("signup-name").value.trim();
  const email = document.getElementById("signup-email").value.trim();
  if (name) state.user.fullName = name;
  if (email) state.user.email = email;
  saveJson(STORAGE_KEYS.USER, state.user);
  showToast("Account created");
  navigateTo("screen-create");
}

function getInitials(name) {
  const parts = (name || "NH").trim().split(/\s+/);
  return ((parts[0]?.[0] || "") + (parts[1]?.[0] || "")).toUpperCase() || "NH";
}

function syncAccountView() {
  document.getElementById("account-avatar-initials").textContent = getInitials(state.user.fullName);
  document.getElementById("account-display-name").textContent = state.user.fullName;
  document.getElementById("account-display-email").textContent = state.user.email;
  document.getElementById("detail-fullname").textContent = state.user.fullName;
  document.getElementById("detail-email").textContent = state.user.email;
}

function syncEditProfileForm() {
  document.getElementById("edit-avatar-initials").textContent = getInitials(state.user.fullName);
  document.getElementById("edit-fullname").value = state.user.fullName;
  document.getElementById("edit-username").value = state.user.username;
  document.getElementById("edit-email").value = state.user.email;
  document.getElementById("edit-phone").value = state.user.phone;
}

function saveProfileChanges() {
  state.user.fullName = document.getElementById("edit-fullname").value.trim() || state.user.fullName;
  state.user.username = document.getElementById("edit-username").value.trim() || state.user.username;
  state.user.email = document.getElementById("edit-email").value.trim() || state.user.email;
  state.user.phone = document.getElementById("edit-phone").value.trim() || state.user.phone;
  saveJson(STORAGE_KEYS.USER, state.user);
  showToast("Profile updated");
  navigateTo("screen-account");
}

function handleChangePassword() {
  const newP = document.getElementById("new-pass").value;
  const confP = document.getElementById("confirm-pass").value;
  if (!newP || newP !== confP) {
    showToast("New password and confirmation must match");
    return;
  }
  state.user.password = newP;
  saveJson(STORAGE_KEYS.USER, state.user);
  document.getElementById("curr-pass").value = "";
  document.getElementById("new-pass").value = "";
  document.getElementById("confirm-pass").value = "";
  showToast("Password updated successfully");
  navigateTo("screen-settings");
}

function cycleQrColorTheme() {
  const themes = [
    { name: "Default Blue", hex: "#1e29c4" },
    { name: "Cyan Cube", hex: "#0097bd" },
    { name: "Classic Dark", hex: "#0b0f19" }
  ];
  const curIdx = themes.findIndex((t) => t.name === state.prefs.qrColorTheme);
  const next = themes[(curIdx + 1) % themes.length];
  state.prefs.qrColorTheme = next.name;
  state.prefs.qrDarkColor = next.hex;
  saveJson(STORAGE_KEYS.PREFS, state.prefs);
  document.getElementById("qr-color-label").textContent = `${next.name}  ›`;
  updateLiveQR();
  renderHistoryList();
}

function togglePreference(key) {
  state.prefs[key] = !state.prefs[key];
  saveJson(STORAGE_KEYS.PREFS, state.prefs);
  const btn = document.getElementById(key === "sound" ? "toggle-sound" : "toggle-vibration");
  btn.classList.toggle("off", !state.prefs[key]);
  showToast(`${key === "sound" ? "Scan Sound" : "Vibration"} ${state.prefs[key] ? "ON" : "OFF"}`);
}

document.addEventListener("DOMContentLoaded", () => {
  const activeScreen = document.querySelector(".screen.active");
  if (activeScreen && activeScreen.id) {
    state.currentScreen = activeScreen.id;
  }
  renderQrInto(document.getElementById("onboarding-qr-box"), "https://cubixapp.com/start", "#1e29c4", 136);
  updateLiveQR();
  renderHistoryList();
});

document.addEventListener("click", (e) => {
  const clicked = e.target.closest("[onclick]");
  if (!clicked) return;
  const code = clicked.getAttribute("onclick");
  if (!code) return;
  const match = code.match(/navigateTo\(['"]([^'"]+)['"]\)/);
  if (match && typeof navigateTo === "function") {
    e.preventDefault();
    navigateTo(match[1]);
  }
});