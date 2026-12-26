import { preparePageHtml } from "./lib/page-metadata.mjs";
import { configuredMember } from "./lib/member-configuration.mjs";
import { configuredPortal } from "./lib/vow-http.mjs";
import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { probeLeadStorage } from "./lib/storage.mjs";
import { getListings, getListing } from "./lib/listings.mjs";
import { acceptLead, retryPending, queueSummary, deliveryConfiguration, validateLead } from "./lib/leads.mjs";
const supportedPages = new Set([
  "/",
  "/listings",
  "/new-development",
  "/communities",
  "/market-insights",
  "/sellers",
  "/account",
  "/member-workspace",
  "/our-team",
  "/join-prime",
  "/home-valuation",
  "/prime-life",
  "/contact-us",
  "/blog",
  "/prime-privacy-policy",
  "/residential",
  "/commercial",
  "/farms",
  "/land",
  "/investing",
  "/find-an-agent",
  "/our-agents",
  "/buyers",
  "/what-is-my-home-worth",
  "/find-my-dream-home",
  "/help-me-relocate",
  "/all-residential",
  "/idx-map-search",
  "/commercial/commercial-lease",
  "/financing",
  "/connect-with-us-to-find-the-right-agent",
  "/schedule-your-investment-strategy-appointment",
]);
const contentRoutes = JSON.parse(await fs.readFile(new URL("./lib/site-routes.json", import.meta.url), "utf8"));
const knownContentRoutes = new Set(Object.values(contentRoutes).flat());
const production = process.env.NODE_ENV === "production";
const vite = production
  ? null
  : await (
      await import("vite")
    ).createServer({ server: { middlewareMode: true }, appType: "spa" });
const mime = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".otf": "font/otf",
  ".woff2": "font/woff2",
  ".svg": "image/svg+xml",
  ".xml": "application/xml",
  ".txt": "text/plain",
};
const portalHandler = configuredPortal();
const memberHandler = configuredMember();
const server = http.createServer(async (req, res) => {
  if (process.env.PRIME_PUBLIC !== "1" || req.url.startsWith("/api/"))
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
  let url;
  try { url = new URL(req.url, "http://localhost"); }
  catch {
    // Reject malformed raw request targets before routing; an uncaught URL
    // exception in this async listener would terminate the whole process.
    res.writeHead(400, { "Content-Type": "application/json", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
    return res.end(JSON.stringify({ error: "This web address is invalid. Check the link and try again." }));
  }
  // One-use setup links must not leak through referrers or cached documents.
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  if (["/account", "/member-workspace"].includes(url.pathname.replace(/\/$/, ""))) {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Frame-Options", "SAMEORIGIN");
  }
  const send = (status, body) => {
    res.writeHead(status, {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    });
    res.end(JSON.stringify(body));
  };
  try {
    let decodedPath;
    try { decodedPath = decodeURIComponent(url.pathname); }
    catch { return send(400, { error: "This web address is invalid. Check the link and try again." }); }
    if (url.pathname.replace(/\/$/, "") === "/member-workspace") res.setHeader("X-Robots-Tag", "noindex, nofollow");
    if (await memberHandler(req, res, url)) return;
    if (await portalHandler(req, res, url)) return;
    if (/^\/(?:blog|privacy) [2-9]\d*\.json$|^\/index [2-9]\d*\.html$/.test(decodedPath))
      return send(404, { error: "Not found" });
    const plainPath = url.pathname.replace(/\/$/, "") || "/";
    const developmentDestination = {
      '/listings/sunningdale-court': '/new-development#crown-sunningdale',
      '/listings/landings-port-stanley': '/new-development#landings-port-stanley',
      '/listings/landings-port-stanley-2': '/new-development#landings-port-stanley',
    }[plainPath];
    if (developmentDestination) {
      res.writeHead(302, { Location: developmentDestination });
      return res.end();
    }
    // Preserve the original relocation article in unpublished review storage
    // and direct old URLs to the new original, sourced guide.
    if (["/blog/moving-to-sarnia-lambton-shores-with-kids-a-parents-guide-to-the-best-neighborhoods", "/moving-to-sarnia-lambton-shores-with-kids-a-parents-guide-to-the-best-neighborhoods"].includes(plainPath)) {
      res.writeHead(302, { Location: "/blog/moving-to-sarnia-and-lambton-shores-family-relocation-guide" });
      return res.end();
    }
    const posts = JSON.parse(await fs.readFile("public/blog.json", "utf8"));
    const oldPost = posts.find((p) => plainPath === "/" + p.slug);
    if (oldPost) {
      res.writeHead(301, { Location: "/blog/" + oldPost.slug });
      return res.end();
    }
    if (plainPath === "/sitemap") {
      res.writeHead(301, { Location: "/sitemap.xml" });
      return res.end();
    }
    if (url.pathname === "/robots.txt") {
      res.writeHead(200, { "Content-Type": "text/plain" });
      return res.end(
        process.env.PRIME_PUBLIC === "1"
          ? "User-agent: *\nAllow: /\nSitemap: https://www.primebrokerage.ca/sitemap.xml\n"
          : "User-agent: *\nDisallow: /\n",
      );
    }
    if (url.pathname === "/sitemap.xml") {
      const routes = [
        "",
        "listings",
        "new-development",
        "communities",
        "market-insights",
        "sellers",
        "account",
        "our-team",
        "join-prime",
        "home-valuation",
        "prime-life",
        "contact-us",
        "find-an-agent",
        "blog",
        "prime-privacy-policy",
        ...[...knownContentRoutes].map(p => p.slice(1)),
      ];
      res.writeHead(200, { "Content-Type": "application/xml" });
      return res.end(
        '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
          routes
            .map(
              (p) =>
                "<url><loc>https://www.primebrokerage.ca/" + p + "</loc></url>",
            )
            .join("") +
          "</urlset>",
      );
    }
    if (["/api/health", "/api/ready"].includes(url.pathname)) {
      const delivery = deliveryConfiguration();
      const storage = await probeLeadStorage();
      let queue = null;
      try { queue = await queueSummary(); } catch { storage.writable = false; storage.error = "Inquiry storage is unavailable"; }
      const ready = delivery.ready && !delivery.testMode && storage.writable;
      return send(url.pathname === "/api/ready" && !ready ? 503 : 200, {
        ok: true, ready, leadsConfigured: delivery.ready, delivery, storage, queue,
        testMode: delivery.testMode,
        readinessScope: "inquiry-delivery",
        readinessLimit: "Does not verify client sold access, listing permissions or whole-site launch readiness.",
      });
    }
    if (url.pathname === "/api/listings")
      return send(200, await getListings(Object.fromEntries(url.searchParams)));
    if (url.pathname.startsWith("/api/listing/")) {
      const listing = await getListing(
        decodeURIComponent(url.pathname.slice(13)),
      );
      return send(
        listing ? 200 : 404,
        listing
          ? { value: listing }
          : { error: "This listing is unavailable or no longer active." },
      );
    }
    if (url.pathname === "/api/leads") {
      if (req.method !== "POST")
        return send(405, { error: "Method not allowed" });
      let body = "";
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 20000)
          return send(413, { error: "Inquiry too long." });
      }
      let raw;
      try {
        raw = JSON.parse(body);
      } catch {
        return send(400, { error: "Invalid inquiry." });
      }
      try { validateLead(raw); } catch (e) { return send(400, {ok:false,error:e.message}); }
      let result;
      try { result = await acceptLead(raw); } catch {
        return send(503, {ok:false,error:"Your inquiry could not be saved. Please call 519 473 9992 or email info@primebrokerage.ca."});
      }
      return send(result.status, result.body);
    }
    if (url.pathname.startsWith("/api/"))
      return send(404, { error: "Not found" });
    if (vite)
      return vite.middlewares(req, res, () => {
        res.writeHead(404);
        res.end("Not found");
      });
    const root = path.resolve("dist");
    let file = path.resolve(root, "." + decodedPath);
    if (!file.startsWith(root + path.sep) && file !== root) {
      res.writeHead(403);
      return res.end();
    }
    let data;
    try {
      data = await fs.readFile(file);
    } catch {
      if (path.extname(url.pathname)) {
        res.writeHead(404);
        return res.end("Not found");
      }
      file = path.join(root, "index.html");
      data = await fs.readFile(file);
    }
    const status =
      file === path.join(root, "index.html") &&
      !supportedPages.has(plainPath) &&
      !knownContentRoutes.has(plainPath) &&
      !/^\/listing\/[a-zA-Z0-9_-]+$/.test(plainPath)
        ? 404
        : 200;
    res.writeHead(status, {
      "Content-Type": mime[path.extname(file)] || "application/octet-stream",
    });
    res.end(file === path.join(root, "index.html") ? preparePageHtml(data.toString("utf8"), plainPath, status, posts) : data);
  } catch (e) {
    send(502, { error: e.message || "Service unavailable. Please retry." });
  }
});
async function recoverQueue() {
  try { const result=await retryPending(); await portalHandler.recoverVerifiedIntakes?.(); if(result.corrupt)console.error("Lead queue has unreadable records requiring review; other records continue processing."); }
  catch { console.error("Lead queue recovery failed; inspect persistent outbox."); }
}
const retryTimer=setInterval(recoverQueue,30000);
retryTimer.unref();
await recoverQueue();
server.listen(
  Number(process.env.PORT) || 5184,
  process.env.HOST || "127.0.0.1",
  () =>
    console.log(
      "PRIME review site: http://127.0.0.1:" +
        (Number(process.env.PORT) || 5184),
    ),
);
