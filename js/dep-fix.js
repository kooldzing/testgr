(function () {
  if (window.__gtDepFix) return;
  window.__gtDepFix = true;

  function token() {
    try {
      return localStorage.getItem("user-token") || "";
    } catch (_) {
      return "";
    }
  }

  function emailGuess() {
    try {
      var known = localStorage.getItem("grok_known");
      if (!known) return "";
      var j = JSON.parse(known);
      if (typeof j === "string" && j.indexOf("@") > 0) return j;
      if (j && typeof j === "object") {
        return j.email || j.user_email || j.mail || "";
      }
    } catch (_) {}
    return "";
  }

  function isDepositIntent(url) {
    var u = String(url || "");
    return u.indexOf("/api/deposit-intent") !== -1 || u.indexOf("/api/user/deposit/intent") !== -1;
  }

  var origFetch = window.fetch;
  if (typeof origFetch !== "function") return;

  window.fetch = function (input, init) {
    init = init || (typeof input === "object" && input !== null && !(input instanceof Request) ? {} : init);
    var url = typeof input === "string" ? input : (input && input.url) || "";
    var method =
      (init && init.method) ||
      (typeof input === "object" && input && input.method) ||
      "GET";

    if (isDepositIntent(url) && String(method).toUpperCase() === "POST") {
      init = Object.assign({}, init || {});
      var headers = {};
      var src = init.headers || (input && input.headers) || {};
      if (src && typeof src.forEach === "function") {
        src.forEach(function (v, k) {
          headers[k] = v;
        });
      } else if (Array.isArray(src)) {
        src.forEach(function (pair) {
          headers[pair[0]] = pair[1];
        });
      } else {
        Object.assign(headers, src || {});
      }
      var tok = token();
      if (tok && !headers.Authorization && !headers.authorization) {
        headers.Authorization = "Bearer " + tok;
      }
      if (!headers["Content-Type"] && !headers["content-type"]) {
        headers["Content-Type"] = "application/json";
      }
      // Attach email when possible so watcher can credit even if token expires mid-flow (mobile Safari).
      try {
        var body = init.body;
        if (typeof body === "string" && body) {
          var data = JSON.parse(body);
          var em = emailGuess();
          if (em && !data.email) data.email = em;
          if (!data.amount_usd && data.amount) data.amount_usd = data.amount;
          init.body = JSON.stringify(data);
        }
      } catch (_) {}
      init.headers = headers;

      // Retry once — flaky mobile networks often drop the first intent call.
      return origFetch.call(this, input, init).then(function (res) {
        if (res && res.ok) return res;
        return new Promise(function (resolve) {
          setTimeout(function () {
            resolve(origFetch.call(window, input, init));
          }, 700);
        });
      }).catch(function () {
        return new Promise(function (resolve, reject) {
          setTimeout(function () {
            origFetch.call(window, input, init).then(resolve, reject);
          }, 900);
        });
      });
    }

    return origFetch.apply(this, arguments);
  };

  var lastIntentKey = "";
  var lastIntentAt = 0;

  function depositPath() {
    try {
      return String(location.pathname || "").indexOf("/deposit") !== -1;
    } catch (_) {
      return false;
    }
  }

  function selectedCoin() {
    var nodes = document.querySelectorAll("[aria-selected='true'], [aria-pressed='true'], .active, .is-active");
    for (var i = 0; i < nodes.length; i++) {
      var t = String(nodes[i].textContent || "").toUpperCase();
      if (/\bSOL\b/.test(t)) return "SOL";
      if (/\bUSDC\b/.test(t)) return "USDC";
      if (/\bUSDT\b/.test(t)) return "USDT";
      if (/\bBTC\b/.test(t)) return "BTC";
      if (/\bETH\b/.test(t)) return "ETH";
      if (/\bBNB\b/.test(t)) return "BNB";
      if (/\bTRX\b/.test(t)) return "TRX";
    }
    return "";
  }

  function selectedNetwork(coin) {
    var body = String((document.body && document.body.innerText) || "");
    if (coin === "SOL" || coin === "USDC") return "Solana";
    if (coin === "BTC") return "Bitcoin";
    if (coin === "ETH") return "Ethereum";
    if (coin === "BNB") return "BEP20";
    if (/TRC20/i.test(body)) return "TRC20";
    if (/ERC20/i.test(body)) return "ERC20";
    return coin === "USDT" ? "TRC20" : "";
  }

  function amountUsd() {
    try {
      var q = new URLSearchParams(location.search || "");
      var fromQuery = parseFloat(q.get("amount") || "");
      if (fromQuery > 0) return fromQuery;
    } catch (_) {}
    var inputs = document.querySelectorAll("input");
    for (var i = 0; i < inputs.length; i++) {
      var n = parseFloat(String(inputs[i].value || "").replace(",", "."));
      if (n >= 10) return n;
    }
    return 0;
  }

  function ensureIntent() {
    if (!depositPath()) return;
    var tok = token();
    if (!tok) return;
    var coin = selectedCoin();
    var amount = amountUsd();
    if (!coin || !(amount > 0)) return;
    var network = selectedNetwork(coin);
    var key = coin + "|" + network + "|" + amount;
    var now = Date.now();
    if (key === lastIntentKey && now - lastIntentAt < 60000) return;
    lastIntentKey = key;
    lastIntentAt = now;
    var payload = { amount_usd: amount, coin: coin, network: network };
    var em = emailGuess();
    if (em) payload.email = em;
    origFetch.call(window, "/api/deposit-intent", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + tok,
      },
      body: JSON.stringify(payload),
    }).catch(function () {});
  }

  setInterval(ensureIntent, 4000);
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", ensureIntent);
  } else {
    ensureIntent();
  }
})();
