/**
 * Sandboxed playground frame document.
 *
 * Served with a deny-all CSP (inline script/style only for this document's own
 * runtime) and `no-store`. The parent embeds it with
 * `sandbox="allow-scripts"` (no `allow-same-origin`), so user code runs in an
 * opaque origin: no cookies, no storage, no parent DOM access, and network
 * requests are blocked by `connect-src 'none'`.
 */

const FRAME_CSP = [
  "default-src 'none'",
  // 'unsafe-eval' enables the Function constructor used to run the JS pane;
  // the opaque origin + connect-src 'none' above confine what that code can do.
  "script-src 'unsafe-inline' 'unsafe-eval'",
  "style-src 'unsafe-inline'",
  "img-src data: blob:",
  "connect-src 'none'",
  "font-src 'none'",
  "form-action 'none'",
  "base-uri 'none'",
  "frame-ancestors 'self'",
].join("; ");

// The frame runtime. Deliberately dependency-free; user HTML/CSS/JS arrives
// only via validated postMessage from the parent (ancestor origin).
const FRAME_RUNTIME = `
(function () {
  var root = document.getElementById('root');
  var styleEl = document.getElementById('user-css');
  var ancestorOrigin = (location.ancestorOrigins && location.ancestorOrigins[0]) || null;

  function send(message) {
    var payload = Object.assign({ type: 'playground:frame' }, message);
    try {
      parent.postMessage(payload, ancestorOrigin || '*');
    } catch (e) { /* parent gone */ }
  }

  function stringify(value) {
    if (value === undefined) return 'undefined';
    if (value === null) return 'null';
    if (typeof value === 'string') return value;
    if (typeof value === 'number' || typeof value === 'boolean' || typeof value === 'bigint') return String(value);
    if (typeof value === 'function') return '[Function ' + (value.name || 'anonymous') + ']';
    if (value instanceof Error) return value.name + ': ' + value.message;
    try {
      var seen = new WeakSet();
      return JSON.stringify(value, function (k, v) {
        if (typeof v === 'object' && v !== null) {
          if (seen.has(v)) return '[Circular]';
          seen.add(v);
        }
        return v;
      });
    } catch (e) {
      return String(value);
    }
  }

  ['log', 'info', 'warn', 'error', 'debug'].forEach(function (level) {
    var original = console[level] ? console[level].bind(console) : function () {};
    console[level] = function () {
      var args = Array.prototype.slice.call(arguments).map(stringify);
      send({ kind: 'console', level: level, text: args.join(' ') });
      try { original.apply(null, arguments); } catch (e) {}
    };
  });

  window.addEventListener('error', function (event) {
    send({
      kind: 'console',
      level: 'error',
      text: 'Uncaught ' + (event.message || 'error') + (event.filename ? ' (' + event.filename + ':' + (event.lineno || '?') + ')' : ''),
    });
  });

  window.addEventListener('unhandledrejection', function (event) {
    send({ kind: 'console', level: 'error', text: 'Unhandled rejection: ' + stringify(event.reason) });
  });

  window.addEventListener('message', function (event) {
    if (ancestorOrigin && event.origin !== ancestorOrigin) return;
    var data = event.data;
    if (!data || data.type !== 'playground:run') return;

    var runId = typeof data.runId === 'string' ? data.runId : '';
    try {
      styleEl.textContent = typeof data.css === 'string' ? data.css : '';
    } catch (e) {}
    try {
      // innerHTML never executes <script> elements, which is what we want:
      // executable JavaScript comes only from the dedicated JS pane below.
      root.innerHTML = typeof data.html === 'string' ? data.html : '';
    } catch (e) {
      send({ kind: 'console', level: 'error', text: 'Failed to render HTML: ' + stringify(e) });
    }

    var js = typeof data.js === 'string' ? data.js : '';
    if (js.trim()) {
      try {
        new Function(js)();
      } catch (err) {
        send({ kind: 'console', level: 'error', text: stringify(err) });
      }
    }
    send({ kind: 'done', runId: runId });
  });

  send({ kind: 'ready' });
})();
`;

const FRAME_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Playground frame</title>
<style id="user-css"></style>
<style>
  html, body { margin: 0; padding: 0; background: #fff; color: #111; font-family: system-ui, sans-serif; }
  body { padding: 12px; }
</style>
</head>
<body>
<div id="root"></div>
<script>${FRAME_RUNTIME}</script>
</body>
</html>
`;

export function GET(): Response {
  return new Response(FRAME_HTML, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy": FRAME_CSP,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
    },
  });
}
