import "dotenv/config";
import neo4j from "neo4j-driver";

const uri = process.env.COGNODB_URI;
const user = process.env.COGNODB_USER || "cognodb";
const password = process.env.COGNODB_PASSWORD;

if (!uri || !password) {
  console.error("Missing COGNODB_URI or COGNODB_PASSWORD. Copy .env.example to .env and fill in your CognoDB credentials.");
  process.exit(1);
}

const driver = neo4j.driver(uri, neo4j.auth.basic(user, password));

const constraintQueries = [
  "CREATE CONSTRAINT role_slug IF NOT EXISTS FOR (r:Role) REQUIRE r.slug IS UNIQUE",
  "CREATE CONSTRAINT skill_slug IF NOT EXISTS FOR (s:Skill) REQUIRE s.slug IS UNIQUE",
  "CREATE CONSTRAINT resource_slug IF NOT EXISTS FOR (x:Resource) REQUIRE x.slug IS UNIQUE"
];

const seedQueries = [
  `MATCH (n) DETACH DELETE n`,
  `UNWIND $roles AS item
CREATE (r:Role {
  slug: item.slug, name: item.name, description: item.description, level: item.level
})`,
  `UNWIND $skills AS item
CREATE (s:Skill {
  slug: item.slug, name: item.name, category: item.category, importance: item.importance
})`,
  `UNWIND $resources AS item
CREATE (x:Resource {
  slug: item.slug, title: item.title, url: item.url, type: item.type
})`,
  `UNWIND $requires AS rel
MATCH (r:Role {slug: rel.role}), (s:Skill {slug: rel.skill})
CREATE (r)-[:REQUIRES {importance: rel.importance}]->(s)`,
  `UNWIND $prerequisites AS rel
MATCH (a:Skill {slug: rel.from}), (b:Skill {slug: rel.to})
CREATE (a)-[:PREREQUISITE_OF]->(b)`,
  `UNWIND $resourcesLinks AS rel
MATCH (s:Skill {slug: rel.skill}), (x:Resource {slug: rel.resource})
CREATE (s)-[:HAS_RESOURCE]->(x)`
];

const roles = [
  { slug:"frontend-developer", name:"Frontend Developer", level:"Entry → Mid", description:"Builds accessible, responsive interfaces and turns product requirements into polished web experiences." },
  { slug:"backend-developer", name:"Backend Developer", level:"Entry → Mid", description:"Designs APIs, services and data flows that make products reliable, secure and scalable." },
  { slug:"fullstack-developer", name:"Full-Stack Developer", level:"Entry → Mid", description:"Connects frontend experiences with backend systems, databases and production workflows." },
  { slug:"data-engineer", name:"Data Engineer", level:"Entry → Mid", description:"Builds dependable pipelines and data systems that make analytics and ML workloads possible." }
];

const skills = [
  {slug:"html",name:"HTML",category:"Frontend",importance:5},
  {slug:"css",name:"CSS",category:"Frontend",importance:5},
  {slug:"javascript",name:"JavaScript",category:"Language",importance:5},
  {slug:"react",name:"React",category:"Frontend",importance:5},
  {slug:"accessibility",name:"Accessibility",category:"Frontend",importance:3},
  {slug:"nodejs",name:"Node.js",category:"Backend",importance:5},
  {slug:"express",name:"Express",category:"Backend",importance:4},
  {slug:"rest-apis",name:"REST APIs",category:"Backend",importance:5},
  {slug:"sql",name:"SQL",category:"Data",importance:5},
  {slug:"mongodb",name:"MongoDB",category:"Data",importance:3},
  {slug:"git",name:"Git",category:"Tools",importance:4},
  {slug:"testing",name:"Testing",category:"Engineering",importance:3},
  {slug:"docker",name:"Docker",category:"DevOps",importance:3},
  {slug:"python",name:"Python",category:"Language",importance:4},
  {slug:"data-modeling",name:"Data Modeling",category:"Data",importance:4},
  {slug:"etl",name:"ETL Pipelines",category:"Data",importance:5}
];

const resources = [
  {slug:"mdn-html",title:"MDN: HTML basics",url:"https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content",type:"Docs"},
  {slug:"mdn-css",title:"MDN: CSS basics",url:"https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Styling_basics",type:"Docs"},
  {slug:"mdn-js",title:"MDN: JavaScript guide",url:"https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide",type:"Docs"},
  {slug:"react-learn",title:"React: Learn",url:"https://react.dev/learn",type:"Docs"},
  {slug:"node-learn",title:"Node.js Learn",url:"https://nodejs.org/en/learn",type:"Docs"},
  {slug:"express-guide",title:"Express: Getting started",url:"https://expressjs.com/en/starter/installing.html",type:"Docs"},
  {slug:"rest-mdn",title:"MDN: HTTP overview",url:"https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview",type:"Docs"},
  {slug:"sql-tutorial",title:"PostgreSQL SQL tutorial",url:"https://www.postgresql.org/docs/current/tutorial-sql.html",type:"Docs"},
  {slug:"mongo-docs",title:"MongoDB manual",url:"https://www.mongodb.com/docs/manual/",type:"Docs"},
  {slug:"git-book",title:"Pro Git book",url:"https://git-scm.com/book/en/v2",type:"Book"},
  {slug:"testing-node",title:"Node.js test runner",url:"https://nodejs.org/api/test.html",type:"Docs"},
  {slug:"docker-get-started",title:"Docker: Get Started",url:"https://docs.docker.com/get-started/",type:"Docs"},
  {slug:"python-tutorial",title:"Python tutorial",url:"https://docs.python.org/3/tutorial/",type:"Docs"},
  {slug:"etl-patterns",title:"AWS: ETL concepts",url:"https://aws.amazon.com/what-is/etl/",type:"Guide"}
];

const requires = [
  {role:"frontend-developer",skill:"html",importance:5},{role:"frontend-developer",skill:"css",importance:5},
  {role:"frontend-developer",skill:"javascript",importance:5},{role:"frontend-developer",skill:"react",importance:5},
  {role:"frontend-developer",skill:"accessibility",importance:3},{role:"frontend-developer",skill:"git",importance:4},
  {role:"frontend-developer",skill:"testing",importance:3},
  {role:"backend-developer",skill:"javascript",importance:4},{role:"backend-developer",skill:"nodejs",importance:5},
  {role:"backend-developer",skill:"express",importance:4},{role:"backend-developer",skill:"rest-apis",importance:5},
  {role:"backend-developer",skill:"sql",importance:5},{role:"backend-developer",skill:"git",importance:4},
  {role:"backend-developer",skill:"testing",importance:3},
  {role:"fullstack-developer",skill:"html",importance:4},{role:"fullstack-developer",skill:"css",importance:4},
  {role:"fullstack-developer",skill:"javascript",importance:5},{role:"fullstack-developer",skill:"react",importance:5},
  {role:"fullstack-developer",skill:"nodejs",importance:5},{role:"fullstack-developer",skill:"express",importance:4},
  {role:"fullstack-developer",skill:"rest-apis",importance:5},{role:"fullstack-developer",skill:"sql",importance:5},
  {role:"fullstack-developer",skill:"mongodb",importance:3},{role:"fullstack-developer",skill:"git",importance:4},
  {role:"fullstack-developer",skill:"testing",importance:3},{role:"fullstack-developer",skill:"docker",importance:3},
  {role:"data-engineer",skill:"python",importance:5},{role:"data-engineer",skill:"sql",importance:5},
  {role:"data-engineer",skill:"data-modeling",importance:5},{role:"data-engineer",skill:"etl",importance:5},
  {role:"data-engineer",skill:"docker",importance:3},{role:"data-engineer",skill:"git",importance:4}
];

const prerequisites = [
  {from:"html",to:"react"},{from:"css",to:"react"},{from:"javascript",to:"react"},
  {from:"javascript",to:"nodejs"},{from:"nodejs",to:"express"},{from:"express",to:"rest-apis"},
  {from:"sql",to:"data-modeling"},{from:"python",to:"etl"},{from:"sql",to:"etl"},
  {from:"git",to:"testing"},{from:"docker",to:"testing"}
];

const resourcesLinks = [
  {skill:"html",resource:"mdn-html"},{skill:"css",resource:"mdn-css"},{skill:"javascript",resource:"mdn-js"},
  {skill:"react",resource:"react-learn"},{skill:"nodejs",resource:"node-learn"},{skill:"express",resource:"express-guide"},
  {skill:"rest-apis",resource:"rest-mdn"},{skill:"sql",resource:"sql-tutorial"},{skill:"mongodb",resource:"mongo-docs"},
  {skill:"git",resource:"git-book"},{skill:"testing",resource:"testing-node"},{skill:"docker",resource:"docker-get-started"},
  {skill:"python",resource:"python-tutorial"},{skill:"etl",resource:"etl-patterns"}
];

try {
  const session = driver.session();
  await session.executeWrite(async (tx) => {
    for (const constraintQuery of constraintQueries) {
      await tx.run(constraintQuery);
    }
    const params = { roles, skills, resources, requires, prerequisites, resourcesLinks };
    for (const seedQuery of seedQueries) {
      await tx.run(seedQuery, params);
    }
  });
  await session.close();
  console.log("Seed completed successfully.");
} catch (error) {
  console.error("Seed failed:", error.message);
  process.exitCode = 1;
} finally {
  await driver.close();
}