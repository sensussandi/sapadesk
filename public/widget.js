(function () {
  var script = document.currentScript || document.querySelector('script[src*="widget.js"]');
  if (!script) return;

  var botId = script.getAttribute("data-bot-id") || "demo-kopi-senja";
  var origin;
  try {
    origin = new URL(script.src, window.location.href).origin;
  } catch (error) {
    origin = window.location.origin;
  }

  var registry = (window.__sapadeskWidgets = window.__sapadeskWidgets || {});
  var key = "sapadesk:" + botId;
  if (registry[key]) {
    registry[key].open();
    return;
  }

  var isOpen = false;
  var launcher = document.createElement("button");
  launcher.type = "button";
  launcher.id = "sapadesk-launcher";
  launcher.setAttribute("aria-label", "Buka asisten chat");
  launcher.setAttribute("aria-expanded", "false");
  launcher.innerHTML =
    '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>';

  var panel = document.createElement("div");
  panel.id = "sapadesk-panel";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "Asisten chat SapaDesk");

  var frame = document.createElement("iframe");
  frame.title = "Asisten chat SapaDesk";
  frame.src = origin + "/widget/" + encodeURIComponent(botId) + "?embed=1";
  frame.setAttribute("allow", "clipboard-write");
  panel.appendChild(frame);

  var style = document.createElement("style");
  style.id = "sapadesk-widget-style";
  style.textContent =
    "#sapadesk-launcher{position:fixed;right:20px;bottom:20px;z-index:2147483000;width:56px;height:56px;border:0;border-radius:9999px;background:#14532D;color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 12px 32px -8px rgba(28,27,24,.24),0 4px 12px -4px rgba(28,27,24,.16);transition:transform .15s ease}" +
    "#sapadesk-launcher:hover{transform:scale(1.04)}" +
    "#sapadesk-launcher:focus-visible{outline:2px solid #14532D;outline-offset:2px}" +
    "#sapadesk-panel{position:fixed;right:20px;bottom:88px;z-index:2147482999;width:380px;height:560px;max-width:calc(100vw - 40px);max-height:calc(100dvh - 108px);border-radius:16px;overflow:hidden;background:#fff;box-shadow:0 12px 32px -8px rgba(28,27,24,.24),0 4px 12px -4px rgba(28,27,24,.16);display:none}" +
    "#sapadesk-panel.open{display:block;animation:sapadesk-in .18s ease}" +
    "#sapadesk-panel iframe{width:100%;height:100%;border:0;display:block;background:#fff}" +
    "@keyframes sapadesk-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}" +
    "@media (max-width:640px){#sapadesk-panel{right:0;bottom:0;width:100%;max-width:none;height:85dvh;max-height:85dvh;border-radius:16px 16px 0 0}#sapadesk-panel.open+#sapadesk-launcher{display:none}}" +
    "@media (prefers-reduced-motion:reduce){#sapadesk-panel.open{animation:none}#sapadesk-launcher{transition:none}}";

  function setOpen(next) {
    isOpen = next;
    panel.classList.toggle("open", isOpen);
    launcher.setAttribute("aria-expanded", isOpen ? "true" : "false");
    launcher.setAttribute("aria-label", isOpen ? "Tutup asisten chat" : "Buka asisten chat");
    if (isOpen) {
      frame.focus();
    } else {
      launcher.focus();
    }
  }

  launcher.addEventListener("click", function () {
    setOpen(!isOpen);
  });

  window.addEventListener("message", function (event) {
    if (event.origin !== origin) return;
    if (event.data && event.data.type === "sapadesk:close") {
      setOpen(false);
    }
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && isOpen) {
      setOpen(false);
    }
  });

  function mount() {
    if (!document.getElementById("sapadesk-widget-style")) {
      document.head.appendChild(style);
    }
    document.body.appendChild(panel);
    document.body.appendChild(launcher);
  }

  if (document.body) {
    mount();
  } else {
    document.addEventListener("DOMContentLoaded", mount);
  }

  registry[key] = {
    open: function () {
      setOpen(true);
    },
  };
})();
