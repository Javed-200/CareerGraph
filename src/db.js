import neo4j from "neo4j-driver";

let driver;

function getDriver() {
  if (driver) return driver;
  const uri = process.env.COGNODB_URI;
  const user = process.env.COGNODB_USER || "cognodb";
  const password = process.env.COGNODB_PASSWORD;

  if (!uri || !password) {
    throw new Error("Missing COGNODB_URI or COGNODB_PASSWORD.");
  }

  driver = neo4j.driver(uri, neo4j.auth.basic(user, password), {
    maxConnectionPoolSize: 20,
    connectionAcquisitionTimeout: 5000,
    connectionTimeout: 5000,
    maxTransactionRetryTime: 10000
  });
  return driver;
}

async function read(cypher, params = {}) {
  const session = getDriver().session();
  try {
    const result = await session.executeRead((tx) => tx.run(cypher, params));
    return result.records;
  } finally {
    await session.close();
  }
}

const roleSummaryQuery = `
MATCH (r:Role)
OPTIONAL MATCH (r)-[:REQUIRES]->(s:Skill)
RETURN r.slug AS slug, r.name AS name, r.description AS description,
       r.level AS level, collect(s.name) AS skills
ORDER BY r.name
`;

const roleDetailsQuery = `
MATCH (r:Role {slug: $slug})
OPTIONAL MATCH (r)-[:REQUIRES]->(s:Skill)
OPTIONAL MATCH (s)-[:HAS_RESOURCE]->(res:Resource)
WITH r, collect(DISTINCT {
  name: s.name, slug: s.slug, category: s.category,
  importance: s.importance
}) AS skills,
collect(DISTINCT {
  title: res.title, url: res.url, type: res.type
}) AS rawResources
RETURN r { .slug, .name, .description, .level, skills: skills,
  resources: [x IN rawResources WHERE x.title IS NOT NULL] } AS role
`;

const recommendationQuery = `
MATCH (r:Role {slug: $roleSlug})-[:REQUIRES]->(target:Skill)
OPTIONAL MATCH (prerequisite:Skill)-[:PREREQUISITE_OF*0..2]->(target)
WITH r, target, collect(DISTINCT target) + collect(DISTINCT prerequisite) AS candidateNodes
UNWIND candidateNodes AS skill
WITH r, skill
WHERE skill IS NOT NULL AND NOT toLower(skill.slug) IN $currentSkills
OPTIONAL MATCH (skill)-[:HAS_RESOURCE]->(res:Resource)
WITH r, skill, collect(DISTINCT {
  title: res.title, url: res.url, type: res.type
}) AS rawResources
RETURN skill {
  .slug, .name, .category, .importance,
  resources: [x IN rawResources WHERE x.title IS NOT NULL]
} AS skill
ORDER BY skill.importance DESC, skill.name
`;

const graphQuery = `
MATCH (center:Skill {slug: $slug})
OPTIONAL MATCH p=(center)-[:PREREQUISITE_OF*1..2]-(neighbor:Skill)
WITH center, collect(DISTINCT neighbor)[0..12] AS neighbors
RETURN {
  center: { id: center.slug, label: center.name, category: center.category },
  nodes: [n IN neighbors | {id: n.slug, label: n.name, category: n.category}]
} AS graph
`;

export async function getHealth() {
  const records = await read("RETURN 1 AS ok, datetime() AS serverTime");
  return { database: "connected", serverTime: records[0].get("serverTime").toString() };
}

export async function getRoles() {
  return (await read(roleSummaryQuery)).map((record) => ({
    slug: record.get("slug"),
    name: record.get("name"),
    description: record.get("description"),
    level: record.get("level"),
    skills: record.get("skills").filter(Boolean)
  }));
}

export async function getRoleDetails(slug) {
  const records = await read(roleDetailsQuery, { slug });
  if (!records.length) return null;
  return normalize(records[0].get("role"));
}

export async function getRecommendations(roleSlug, currentSkills) {
  const records = await read(recommendationQuery, { roleSlug, currentSkills });
  const skills = records.map((record) => normalize(record.get("skill")));
  const unique = [...new Map(skills.map((item) => [item.slug, item])).values()];
  return { skills: unique.slice(0, 12), meta: { currentSkills: currentSkills.length } };
}

export async function getSkillGraph(slug) {
  const records = await read(graphQuery, { slug });
  if (!records.length) return null;
  const graph = normalize(records[0].get("graph"));
  const nodes = [graph.center, ...graph.nodes];
  const uniqueNodes = [...new Map(nodes.map((n) => [n.id, n])).values()];
  const edges = uniqueNodes
    .filter((n) => n.id !== graph.center.id)
    .map((n) => ({ source: graph.center.id, target: n.id }));
  return { nodes: uniqueNodes, edges };
}

function normalize(value) {
  if (neo4j.isInt(value)) return value.toNumber();
  if (Array.isArray(value)) return value.map(normalize);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, normalize(item)]));
  }
  return value;
}

export async function closeDriver() {
  if (driver) {
    await driver.close();
    driver = undefined;
  }
}