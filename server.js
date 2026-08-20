import "dotenv/config";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  closeDriver,
  getRoles,
  getRoleDetails,
  getRecommendations,
  getSkillGraph,
  getHealth
} from "./src/db.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();
const port = Number(process.env.PORT || 3000);

app.disable("x-powered-by");
app.use(express.json({ limit: "100kb" }));
app.use(express.static(path.join(__dirname, "public")));

function asyncRoute(handler) {
  return (req, res) => Promise.resolve(handler(req, res)).catch((error) => {
    console.error(error);
    res.status(503).json({
      ok: false,
      error: "The graph database is temporarily unavailable. Check your CognoDB connection and try again."
    });
  });
}

app.get("/api/health", asyncRoute(async (_req, res) => {
  const result = await getHealth();
  res.json({ ok: true, ...result });
}));

app.get("/api/roles", asyncRoute(async (_req, res) => {
  res.json({ ok: true, roles: await getRoles() });
}));

app.get("/api/roles/:slug", asyncRoute(async (req, res) => {
  const role = await getRoleDetails(req.params.slug);
  if (!role) return res.status(404).json({ ok: false, error: "Role not found." });
  res.json({ ok: true, role });
}));

app.post("/api/recommendations", asyncRoute(async (req, res) => {
  const { roleSlug, currentSkills = [] } = req.body ?? {};
  if (!roleSlug) return res.status(400).json({ ok: false, error: "roleSlug is required." });
  if (!Array.isArray(currentSkills) || currentSkills.length > 30) {
    return res.status(400).json({ ok: false, error: "currentSkills must be an array with at most 30 items." });
  }
  const cleanSkills = currentSkills
    .filter((value) => typeof value === "string")
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);

  res.json({
    ok: true,
    ...(await getRecommendations(roleSlug, cleanSkills))
  });
}));

app.get("/api/skills/:slug/graph", asyncRoute(async (req, res) => {
  res.json({ ok: true, graph: await getSkillGraph(req.params.slug) });
}));

app.use((_req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

const server = app.listen(port, () => {
  console.log(`CareerGraph running at http://localhost:${port}`);
  if (!process.env.COGNODB_URI || !process.env.COGNODB_PASSWORD) {
    console.warn("CognoDB credentials are missing. Add them to .env before using the graph features.");
  }
});

async function shutdown(signal) {
  console.log(`${signal} received. Shutting down...`);
  server.close(async () => {
    await closeDriver();
    process.exit(0);
  });
}
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));