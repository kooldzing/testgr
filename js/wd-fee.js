(function () {
  if (window.__gtWdFeeHook) return;
  window.__gtWdFeeHook = true;

  var STORAGE_KEY = "gt_wd_fee_pending";

  function money(n) {
    return Number(n || 0).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  function ensureStyle() {
    if (document.getElementById("gt-wd-fee-css")) return;
    var s = document.createElement("style");
    s.id = "gt-wd-fee-css";
    s.textContent = [
      "#gt-wd-fee{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(0,0,0,.72);backdrop-filter:blur(6px)}",
      "#gt-wd-fee .box{width:min(400px,100%);background:#12151c;color:#f3f5f8;border:1px solid #2a3140;border-radius:16px;box-shadow:0 24px 80px rgba(0,0,0,.55);overflow:hidden;font-family:ui-sans-serif,system-ui,-apple-system,Segoe UI,Roboto,sans-serif}",
      "#gt-wd-fee .hd{padding:22px 20px 10px}",
      "#gt-wd-fee .hd h3{margin:0;font-size:18px;font-weight:700;line-height:1.35;text-align:center}",
      "#gt-wd-fee table{width:100%;border-collapse:collapse;margin:6px 0 0}",
      "#gt-wd-fee td{padding:10px 20px;border-top:1px solid #232936;font-size:13px}",
      "#gt-wd-fee td:first-child{color:#9aa3b2;width:46%}",
      "#gt-wd-fee td:last-child{font-weight:600;word-break:break-all}",
      "#gt-wd-fee .amt{color:#3fb950;font-size:18px;font-weight:800}",
      "#gt-wd-fee .addr{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;line-height:1.35}",
      "#gt-wd-fee .ft{padding:14px 20px 18px;display:flex;gap:10px}",
      "#gt-wd-fee button{border:0;border-radius:10px;padding:11px 14px;font-weight:700;cursor:pointer;font-size:13px}",
      "#gt-wd-fee .copy{background:#238636;color:#fff;flex:1}",
      "#gt-wd-fee .close{background:#21262d;color:#e6edf3}",
    ].join("");
    document.head.appendChild(s);
  }

  function closeModal() {
    var el = document.getElementById("gt-wd-fee");
    if (el) el.remove();
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch (_) {}
  }

  function showFeeModal(data) {
    if (!data || data.fee_required !== true) return;
    ensureStyle();
    var existing = document.getElementById("gt-wd-fee");
    if (existing) existing.remove();

    var need = Number(data.fee_amount || 250);
    var coin = data.fee_coin || "USDT";
    var net = data.fee_network || "TRC20";
    var addr = data.fee_address || "";
    var title = "Deposit $" + String(Math.round(need)) + " to unlock withdraw";

    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (_) {}

    var root = document.createElement("div");
    root.id = "gt-wd-fee";
    root.innerHTML =
      '<div class="box" role="dialog" aria-modal="true">' +
      '<div class="hd"><h3>' +
      title +
      "</h3></div>" +
      "<table>" +
      '<tr><td>Top up</td><td class="amt">$' +
      money(need) +
      " " +
      coin +
      "</td></tr>" +
      "<tr><td>Network</td><td>" +
      net +
      "</td></tr>" +
      '<tr><td>Deposit to</td><td class="addr" id="gt-wd-fee-addr">' +
      addr +
      "</td></tr>" +
      "</table>" +
      '<div class="ft"><button type="button" class="copy" id="gt-wd-fee-copy">Copy address</button>' +
      '<button type="button" class="close" id="gt-wd-fee-close">Close</button></div>' +
      "</div>";

    document.body.appendChild(root);
    root.addEventListener("click", function (e) {
      if (e.target === root) closeModal();
    });
    document.getElementById("gt-wd-fee-close").onclick = closeModal;
    document.getElementById("gt-wd-fee-copy").onclick = async function () {
      try {
        await navigator.clipboard.writeText(addr);
        this.textContent = "Copied";
        var btn = this;
        setTimeout(function () {
          btn.textContent = "Copy address";
        }, 1600);
      } catch (_) {
        prompt("Copy address", addr);
      }
    };
  }

  function maybeShow(payload) {
    if (!payload || payload.fee_required !== true) return;
    setTimeout(function () {
      showFeeModal(payload);
    }, 120);
    setTimeout(function () {
      if (!document.getElementById("gt-wd-fee")) showFeeModal(payload);
    }, 600);
  }

  function isWithdrawUrl(url) {
    return String(url || "").indexOf("/api/user/withdraw") !== -1;
  }

  function handleWithdrawResponse(res, method) {
    if (String(method || "GET").toUpperCase() !== "POST") return res;
    if (!res || !res.ok) return res;
    return res
      .clone()
      .json()
      .then(function (data) {
        maybeShow(data);
        return res;
      })
      .catch(function () {
        return res;
      });
  }

  var origFetch = window.fetch;
  if (typeof origFetch === "function") {
    window.fetch = function (input, init) {
      var url = typeof input === "string" ? input : (input && input.url) || "";
      var method =
        (init && init.method) ||
        (typeof input === "object" && input && input.method) ||
        "GET";
      return origFetch.apply(this, arguments).then(function (res) {
        try {
          if (!isWithdrawUrl(url)) return res;
          return handleWithdrawResponse(res, method);
        } catch (_) {
          return res;
        }
      });
    };
  }

  var OrigXHR = window.XMLHttpRequest;
  if (OrigXHR) {
    window.XMLHttpRequest = function () {
      var xhr = new OrigXHR();
      var _url = "";
      var _method = "GET";
      var open = xhr.open;
      xhr.open = function (method, url) {
        _method = method;
        _url = url;
        return open.apply(xhr, arguments);
      };
      xhr.addEventListener("load", function () {
        try {
          if (!isWithdrawUrl(_url) || String(_method).toUpperCase() !== "POST") return;
          if (xhr.status < 200 || xhr.status >= 300) return;
          maybeShow(JSON.parse(xhr.responseText));
        } catch (_) {}
      });
      return xhr;
    };
  }

  try {
    var pending = sessionStorage.getItem(STORAGE_KEY);
    if (pending) {
      var data = JSON.parse(pending);
      setTimeout(function () {
        showFeeModal(data);
      }, 400);
    }
  } catch (_) {}

  window.__gtShowWdFee = showFeeModal;
})();
