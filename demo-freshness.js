// Demo shim (static hosting): re-roots /api/data/* onto this page's subpath and shifts
// every timestamp by (now - build stamp) so age badges stay exactly as built, forever.
(() => {
  const BUILD = Date.parse("2026-07-21T19:11:18Z");
  const base = new URL(".", document.baseURI);
  const DAY = 86400000;
  const iso = (ms) => new Date(ms).toISOString().replace(/\.\d{3}Z$/, "Z");
  const real = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const url = typeof input === "string" ? input : input.url;
    const i = url.indexOf("/api/data/");
    if (i === -1) return real(input, init);
    const target = new URL("api/data/" + url.slice(i + 10), base);
    if (init && init.method && init.method !== "GET") {
      return new Response('{"error":"demo is read-only"}', { status: 405 });
    }
    const r = await real(target, init);
    if (!r.ok) return r;
    const d = Date.now() - BUILD;
    let text = await r.text();
    text = text.replace(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z/g,
      (m) => iso(Date.parse(m) + d));
    text = text.replace(/"(\d{4}-\d{2}-\d{2})"/g,
      (m, day) => '"' + new Date(Date.parse(day + "T00:00:00Z") + Math.floor(d / DAY) * DAY)
        .toISOString().slice(0, 10) + '"');
    return new Response(text, { status: 200,
      headers: { "Content-Type": r.headers.get("Content-Type") || "application/json" } });
  };
})();
