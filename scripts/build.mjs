import fs from "node:fs/promises";
import { build } from "vite";
import { prepareDist } from "./prepare-dist.mjs";
const order = [
  "homepage-shared",
  "data",
  "ampre",
  "Chrome",
  "HomeMap",
  "HomeConsumer",
  "AgentsAbout",
];
const chunks = await Promise.all(
  order.map((name) => fs.readFile(`src/legacy/${name}.jsx`, "utf8")),
);
const app = await fs.readFile("src/App.jsx", "utf8");
// Derive finite content routes from the same source used by the frontend.
const agents = [...chunks[1].matchAll(/slug:\s*'([a-z0-9-]+)'/g)].map(m => "/agents/" + m[1]);
const communityRows = JSON.parse(await fs.readFile("lib/communities.json", "utf8"));
if (!agents.length || !communityRows.length) throw new Error("Cannot build content route manifest");
const communities = communityRows.map(c => "/communities/" + c[0]);
const posts = JSON.parse(await fs.readFile("public/blog.json", "utf8"));
const manifest = { agents, communities, articles: posts.map(p => "/blog/" + p.slug) };
await fs.writeFile("lib/article-metadata.json", JSON.stringify(posts.map(({slug, title, date, archive}) => ({slug, title, date, ...(archive === false ? {archive:false} : {})})), null, 2) + "\n");
await fs.mkdir("lib", { recursive: true });
await fs.writeFile("lib/site-routes.json", JSON.stringify(manifest, null, 2) + "\n");

await fs.writeFile(
  "src/main.jsx",
  "import SITE_ROUTES from '../lib/site-routes.json';\nimport React from 'react';\nimport * as ReactDOM from 'react-dom/client';\nimport './responsive.css';\n" +
    chunks.join("\n") +
    "\n" +
    app,
);
if (!process.argv.includes("--generate-only"))
  await prepareDist(process.cwd(), outDir => build({ server: { host: "127.0.0.1" }, build: { outDir } }));
