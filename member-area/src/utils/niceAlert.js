// src/utils/niceAlert.js
// Tailwind-based toast & confirm (vanilla JS, no React)

const ICONS = {
  success:
    '<svg viewBox="0 0 24 24" class="w-5 h-5"><path fill="currentColor" d="M12 22a10 10 0 1 1 0-20a10 10 0 0 1 0 20Zm-1.1-6.1l6-6a1 1 0 1 0-1.4-1.4l-5.3 5.29l-2.1-2.1a1 1 0 1 0-1.4 1.42l2.8 2.79a1 1 0 0 0 1.4 0Z"/></svg>',
  error:
    '<svg viewBox="0 0 24 24" class="w-5 h-5"><path fill="currentColor" d="M12 2a10 10 0 1 0 .001 20.001A10 10 0 0 0 12 2Zm-1 5h2v7h-2V7Zm0 9h2v2h-2v-2Z"/></svg>',
  warning:
    '<svg viewBox="0 0 24 24" class="w-5 h-5"><path fill="currentColor" d="M11.25 3.5a1.5 1.5 0 0 1 2.6 0l8 14A1.5 1.5 0 0 1 20.6 20H3.4a1.5 1.5 0 0 1-1.3-2.5l8-14ZM11 8v5h2V8h-2Zm0 7v2h2v-2h-2Z"/></svg>',
  info:
    '<svg viewBox="0 0 24 24" class="w-5 h-5"><path fill="currentColor" d="M12 2a10 10 0 1 0 10 10A10.011 10.011 0 0 0 12 2Zm-1 5h2v2h-2Zm0 4h2v7h-2Z"/></svg>',
};

function ensureToastContainer() {
  let root = document.getElementById("toast-root");
  if (!root) {
    root = document.createElement("div");
    root.id = "toast-root";
    root.setAttribute("aria-live", "polite");
    root.className =
      "fixed top-4 right-4 z-[1000] flex flex-col gap-3 pointer-events-none";
    document.body.appendChild(root);
  }
  return root;
}

function colorByType(type) {
  switch (type) {
    case "success":
      return { ring: "ring-green-200", text: "text-green-800", bgIcon: "bg-green-100" };
    case "error":
      return { ring: "ring-red-200", text: "text-red-800", bgIcon: "bg-red-100" };
    case "warning":
      return { ring: "ring-amber-200", text: "text-amber-800", bgIcon: "bg-amber-100" };
    default:
      return { ring: "ring-blue-200", text: "text-blue-800", bgIcon: "bg-blue-100" };
  }
}

export function showToast({ type = "info", title, message, duration = 4500 } = {}) {
  const root = ensureToastContainer();
  const colors = colorByType(type);
  const el = document.createElement("div");
  el.role = "alert";
  el.className =
    `pointer-events-auto w-80 sm:w-96 rounded-xl bg-white shadow-xl ring-1 ${colors.ring} p-4 flex gap-3 items-start transition transform duration-200 ease-out opacity-0 translate-y-2`;
  el.innerHTML = `
    <div class="shrink-0 ${colors.bgIcon} rounded-full p-2 text-current ${colors.text}">
      ${ICONS[type] || ICONS.info}
    </div>
    <div class="flex-1">
      ${title ? `<div class="font-semibold ${colors.text}">${title}</div>` : ""}
      <div class="text-sm text-gray-700 leading-relaxed">${message || ""}</div>
    </div>
    <button class="ml-2 shrink-0 text-gray-400 hover:text-gray-600 focus:outline-none" aria-label="Tutup">
      &times;
    </button>
  `;

  const closeBtn = el.querySelector("button");
  let timer;
  function remove() {
    el.classList.add("opacity-0", "translate-y-2");
    el.classList.remove("opacity-100", "translate-y-0");
    setTimeout(() => el.remove(), 200);
  }
  closeBtn.addEventListener("click", remove);

  root.appendChild(el);
  requestAnimationFrame(() => {
    el.classList.remove("opacity-0", "translate-y-2");
    el.classList.add("opacity-100", "translate-y-0");
  });

  if (duration > 0) {
    timer = setTimeout(remove, duration);
    el.addEventListener("mouseenter", () => clearTimeout(timer));
    el.addEventListener("mouseleave", () => (timer = setTimeout(remove, 1500)));
  }
  return el;
}

export const toast = {
  success(message, opts = {}) { return showToast({ type: "success", message, ...opts }); },
  error(message, opts = {})   { return showToast({ type: "error",   message, ...opts }); },
  warning(message, opts = {}) { return showToast({ type: "warning", message, ...opts }); },
  info(message, opts = {})    { return showToast({ type: "info",    message, ...opts }); },
};

// Simple confirm modal (Promise<boolean>)
export function confirm({
  title = "Konfirmasi",
  message = "Apakah Anda yakin?",
  confirmText = "Ya, lanjut",
  cancelText = "Batal",
  tone = "warning",
} = {}) {
  return new Promise((resolve) => {
    const palette = colorByType(tone);
    const overlay = document.createElement("div");
    overlay.className =
      "fixed inset-0 z-[1100] bg-black/40 backdrop-blur-[2px] flex items-center justify-center p-4";
    overlay.innerHTML = `
      <div class="w-full max-w-md rounded-2xl bg-white shadow-2xl ring-1 ring-gray-200 p-5 transform transition duration-200 ease-out scale-95 opacity-0">
        <div class="flex items-start gap-3">
          <div class="${palette.bgIcon} ${palette.text} rounded-full p-2">
            ${ICONS.warning}
          </div>
          <div class="flex-1">
            <h3 class="text-base font-semibold text-gray-900">${title}</h3>
            <p class="mt-1 text-sm text-gray-600">${message}</p>
          </div>
        </div>
        <div class="mt-5 flex justify-end gap-3">
          <button class="px-4 py-2 rounded-lg ring-1 ring-gray-200 text-gray-700 hover:bg-gray-50" data-act="cancel">${cancelText}</button>
          <button class="px-4 py-2 rounded-lg ${palette.text} hover:opacity-90 bg-opacity-10 ${palette.bgIcon}" data-act="ok">${confirmText}</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    const panel = overlay.firstElementChild;
    requestAnimationFrame(() => {
      panel.classList.remove("scale-95", "opacity-0");
      panel.classList.add("scale-100", "opacity-100");
    });
    function close(v) {
      panel.classList.add("scale-95", "opacity-0");
      setTimeout(() => { overlay.remove(); resolve(v); }, 160);
    }
    overlay.addEventListener("click", (e) => { if (e.target === overlay) close(false); });
    overlay.querySelector('[data-act="cancel"]').addEventListener("click", () => close(false));
    overlay.querySelector('[data-act="ok"]').addEventListener("click", () => close(true));
    document.addEventListener("keydown", function onKey(e) {
      if (e.key === "Escape") { document.removeEventListener("keydown", onKey); close(false); }
    });
  });
}
