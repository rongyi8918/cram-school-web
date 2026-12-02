/*
  啟航補習班單頁官網互動
  - 手機選單、課程頁籤、專區彈窗、預約表單驗證
  - 預約資料要寫進 Google 試算表時，請看 submitBooking 裡的 fetch 註解
*/

const GAS_WEB_APP_URL = "";

document.addEventListener("DOMContentLoaded", () => {
  const year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());

  setupNav();
  setupTabs();
  setupModals();
  setupBookingForm();
  setupPortalLinks();
});

function setupNav() {
  const toggle = document.getElementById("nav-toggle");
  const nav = document.getElementById("primary-nav");
  const backdrop = document.querySelector(".nav-backdrop");
  const header = document.querySelector(".site-header");
  if (!toggle || !nav || !header) return;

  const links = Array.from(nav.querySelectorAll("a"));

  function placeMenu() {
    document.documentElement.style.setProperty("--header-offset", header.offsetHeight + "px");
  }

  function closeMenu() {
    nav.classList.remove("is-open");
    toggle.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "開啟選單");
    backdrop?.classList.remove("is-open");
    if (!document.querySelector(".modal.is-open")) {
      document.body.classList.remove("is-locked");
    }
  }

  function openMenu() {
    placeMenu();
    nav.classList.add("is-open");
    toggle.classList.add("is-open");
    toggle.setAttribute("aria-expanded", "true");
    toggle.setAttribute("aria-label", "關閉選單");
    backdrop?.classList.add("is-open");
    document.body.classList.add("is-locked");
  }

  toggle.addEventListener("click", () => {
    if (nav.classList.contains("is-open")) closeMenu();
    else openMenu();
  });

  backdrop?.addEventListener("click", closeMenu);
  links.forEach((link) => link.addEventListener("click", closeMenu));

  window.addEventListener("resize", () => {
    placeMenu();
    if (window.innerWidth > 1040) closeMenu();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && nav.classList.contains("is-open") && !document.querySelector(".modal.is-open")) {
      closeMenu();
      toggle.focus();
    }
  });

  const sections = links
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          links.forEach((link) => {
            link.classList.toggle("is-active", link.getAttribute("href") === "#" + entry.target.id);
          });
        });
      },
      { rootMargin: "-45% 0px -50% 0px", threshold: 0 }
    );
    sections.forEach((section) => observer.observe(section));
  }
}

function setupTabs() {
  const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
  if (!tabs.length) return;

  function activate(tab, moveFocus) {
    tabs.forEach((item) => {
      const selected = item === tab;
      item.classList.toggle("is-active", selected);
      item.setAttribute("aria-selected", selected ? "true" : "false");
      const panel = document.getElementById(item.getAttribute("aria-controls"));
      if (panel) panel.hidden = !selected;
    });
    if (moveFocus) tab.focus();
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => activate(tab, false));
    tab.addEventListener("keydown", (event) => {
      let next = null;
      if (event.key === "ArrowRight") next = tabs[(index + 1) % tabs.length];
      if (event.key === "ArrowLeft") next = tabs[(index - 1 + tabs.length) % tabs.length];
      if (!next) return;
      event.preventDefault();
      activate(next, true);
    });
  });
}

function setupModals() {
  const portalButton = document.getElementById("open-portal");
  const portalModal = document.getElementById("portal-modal");
  if (portalButton && portalModal) {
    portalButton.addEventListener("click", () => openModal(portalModal));
  }

  document.querySelectorAll(".modal").forEach((modal) => {
    modal.addEventListener("click", (event) => {
      if (event.target.closest("[data-close]")) closeModal(modal);
    });
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    const opened = document.querySelector(".modal.is-open");
    if (opened) closeModal(opened);
  });
}

let lastFocus = null;

function openModal(modal) {
  const nav = document.getElementById("primary-nav");
  const toggle = document.getElementById("nav-toggle");
  nav?.classList.remove("is-open");
  toggle?.classList.remove("is-open");
  toggle?.setAttribute("aria-expanded", "false");
  document.querySelector(".nav-backdrop")?.classList.remove("is-open");

  lastFocus = document.activeElement;
  modal.classList.add("is-open");
  modal.setAttribute("aria-hidden", "false");
  document.body.classList.add("is-locked");
  const focusTarget = modal.querySelector(".modal-close, .btn");
  focusTarget?.focus();
}

function closeModal(modal) {
  modal.classList.remove("is-open");
  modal.setAttribute("aria-hidden", "true");
  if (!document.querySelector(".nav-links.is-open")) {
    document.body.classList.remove("is-locked");
  }
  if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
}

function setupPortalLinks() {
  document.querySelectorAll(".portal-card").forEach((link) => {
    link.addEventListener("click", (event) => {
      const href = (link.getAttribute("href") || "").trim();
      const hint = link.querySelector(".portal-hint");
      if (!href || href === "#") {
        event.preventDefault();
        if (hint) hint.textContent = "網址尚未設定。請在 index.html 把這個按鈕的 href 改成外部連結。";
      }
    });
  });
}

function setupBookingForm() {
  const form = document.getElementById("booking-form");
  if (!form) return;

  form.addEventListener("input", (event) => {
    const target = event.target;
    if (target instanceof HTMLInputElement || target instanceof HTMLSelectElement) {
      setFieldError(target, "");
      const summary = document.getElementById("form-error");
      if (summary) summary.textContent = "";
    }
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    submitBooking(form);
  });
}

async function submitBooking(form) {
  const studentName = form.querySelector("#student-name");
  const schoolGrade = form.querySelector("#school-grade");
  const subject = form.querySelector("#subject");
  const phone = form.querySelector("#phone");
  const contactTime = form.querySelector("#contact-time");
  const summary = document.getElementById("form-error");
  const fields = [studentName, schoolGrade, subject, phone, contactTime];

  const checks = [
    [studentName, studentName.value.trim().length >= 2 ? "" : "請填寫學生姓名（至少 2 個字）。"],
    [schoolGrade, schoolGrade.value.trim().length >= 2 ? "" : "請填寫就讀學校與年級。"],
    [subject, subject.value ? "" : "請選擇想試聽的科目。"],
    [phone, isValidPhone(phone.value) ? "" : "請填寫有效的聯絡電話（例如 0912-345-678）。"],
    [contactTime, contactTime.value ? "" : "請選擇方便聯絡的時段。"]
  ];

  let firstInvalid = null;
  checks.forEach(([field, message]) => {
    setFieldError(field, message);
    if (message && !firstInvalid) firstInvalid = field;
  });

  if (firstInvalid) {
    if (summary) summary.textContent = "請先修正標示的欄位。";
    firstInvalid.focus();
    return;
  }

  if (summary) summary.textContent = "";

  const payload = {
    studentName: studentName.value.trim(),
    schoolGrade: schoolGrade.value.trim(),
    subject: subject.value,
    phone: phone.value.trim(),
    contactTime: contactTime.value,
    submittedAt: new Date().toISOString()
  };

  /*
    之後串接 Google Apps Script：
    1. 把上方 GAS_WEB_APP_URL 改成網頁應用程式網址（/exec 結尾）。
    2. 部署時執行身分用您的帳號，存取權選「任何人」。
    3. 刪掉這段註解的斜線後即可送出。
       用 text/plain 可避開瀏覽器對 application/json 的預檢，Apps Script 較容易收到。
    4. Apps Script 端用 JSON.parse(e.postData.contents) 讀取 payload。
       欄位：studentName、schoolGrade、subject、phone、contactTime、submittedAt。

    if (!GAS_WEB_APP_URL) {
      if (summary) summary.textContent = "尚未設定 Google Apps Script 網址。";
      return;
    }
    try {
      const response = await fetch(GAS_WEB_APP_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error("預約送出失敗");
    } catch (error) {
      if (summary) summary.textContent = "送出時發生問題，請稍後再試，或改打頁尾電話。";
      return;
    }
  */

  console.info(
    "試聽預約已通過檢查。啟用 fetch 前不會寫入試算表。",
    payload,
    GAS_WEB_APP_URL || "（尚未填寫 GAS_WEB_APP_URL）"
  );
  form.reset();
  fields.forEach((field) => setFieldError(field, ""));

  const successModal = document.getElementById("success-modal");
  if (successModal) openModal(successModal);
}

function setFieldError(field, message) {
  const error = document.getElementById(field.id + "-error");
  if (!error) return;
  error.textContent = message;
  if (message) field.setAttribute("aria-invalid", "true");
  else field.removeAttribute("aria-invalid");
}

function isValidPhone(value) {
  const compact = value.trim().replace(/[\s-]/g, "");
  if (!/^\+?[0-9]+$/.test(compact)) return false;
  if (/^09\d{8}$/.test(compact)) return true;
  if (/^0\d{8,9}$/.test(compact)) return true;
  if (/^\+8869\d{8}$/.test(compact)) return true;
  if (/^8869\d{8}$/.test(compact)) return true;
  return false;
}
