# CareerGraph — CognoDB Graph Database Application

CareerGraph is a small, production-minded web application that turns a candidate's existing skills into a graph-powered learning path for a target software career.

Built for the **Wexa AI CognoDB take-home assignment**.

## Why this use case?

Career planning is fundamentally about relationships: a role requires skills, skills have prerequisites, and skills connect to learning resources. Those relationships become more useful as the graph grows.

A relational schema could store the same entities, but queries such as "which prerequisite skills are connected to this role through one or two hops, excluding what I already know?" require several joins and recursive-query logic. In a graph, that is a direct relationship traversal.

## What the app does

1. Choose a target role.
2. Select the skills you already know.
3. CareerGraph traverses the CognoDB graph to find missing required/prerequisite skills.
4. Each recommendation can expose a learning resource.
5. The graph explorer visualizes connected skills.

## Data model

```mermaid
graph LR
  Role -->|REQUIRES| Skill
  Skill -->|PREREQUISITE_OF| Skill
  Skill -->|HAS_RESOURCE| Resource
```

### Nodes

- `Role`: target career, level, description
- `Skill`: skill name, category, importance
- `Resource`: title, URL, resource type

### Relationships

- `(:Role)-[:REQUIRES]->(:Skill)`
- `(:Skill)-[:PREREQUISITE_OF]->(:Skill)`
- `(:Skill)-[:HAS_RESOURCE]->(:Resource)`

## Architecture

```text
Browser
  │
  ▼
Express API
  │
  ├── validation / error handling
  │
  ▼
Neo4j official JS driver
  │
  ▼
CognoDB Cloud (openCypher over Bolt)
```

The database layer is isolated in `src/db.js`; the UI is a static frontend under `public/`.

## Requirements covered

- Thoughtful labeled nodes, typed relationships and properties.
- Realistic seed data in `seed.js`.
- Parameterized Cypher through the official Neo4j driver.
- Multi-hop traversal using `[:PREREQUISITE_OF*0..2]`.
- A graph-native query that is awkward in a traditional relational schema.
- Functional web UI with loading, empty and database-error states.
- Environment-based connection details.
- Graceful API failure when CognoDB is unreachable.
- Included Dockerfile for straightforward deployment.
- Included `cypher/queries.cypher` with the main queries documented.

## Local setup

### 1. Create a CognoDB instance

Create an account at `https://console.cognodb.com/signup`, create a free `c0` instance, and copy the generated password when it is displayed. The assignment specifies a connection URI like:

```text
bolt+s://<instance-id>.databases.cognodb.cloud
```

### 2. Configure environment variables

```bash
cp .env.example .env
```

Then fill in:

```env
COGNODB_URI=bolt+s://<instance-id>.databases.cognodb.cloud
COGNODB_USER=cognodb
COGNODB_PASSWORD=your-generated-password
PORT=3000
```

Never commit `.env`.

### 3. Install dependencies

```bash
npm install
```

### 4. Load seed data

```bash
npm run seed
```

The seed creates constraints, clears the existing graph, and loads roles, skills, prerequisites and resources.

> `npm run seed` is intentionally destructive for this small assignment database. Do not run it against unrelated production data.

### 5. Start the application

```bash
npm start
```

Open `http://localhost:3000`.

For development:

```bash
npm run dev
```

For a quick syntax check:

```bash
npm run check
```

## Deployment

The included `Dockerfile` works on free/container-friendly hosts such as Render.

Set these environment variables on the host:

- `COGNODB_URI`
- `COGNODB_USER`
- `COGNODB_PASSWORD`
- `NODE_ENV=production`

Build/start commands:

```text
Build: npm ci
Start: npm start
```

After deployment, keep the CognoDB instance running as requested by the assignment.

## API

### `GET /api/health`

Checks connectivity with a minimal parameter-free query.

### `GET /api/roles`

Returns all target roles and their required skills.

### `GET /api/roles/:slug`

Returns role details, skills and related learning resources.

### `POST /api/recommendations`

Example:

```json
{
  "roleSlug": "fullstack-developer",
  "currentSkills": ["html", "css", "javascript"]
}
```

Returns missing connected skills, ordered by importance.

### `GET /api/skills/:slug/graph`

Returns a compact graph view around a skill.

## Main graph query

The core recommendation traversal is:

```cypher
MATCH (r:Role {slug: $roleSlug})-[:REQUIRES]->(target:Skill)
OPTIONAL MATCH (target)-[:PREREQUISITE_OF*0..2]->(downstream:Skill)
...
```

The `$roleSlug` and `$currentSkills` values are passed as driver parameters; no user input is concatenated into Cypher.

## Project structure

```text
careergraph-cognodb/
├── public/
│   ├── app.js
│   ├── index.html
│   └── styles.css
├── src/
│   └── db.js
├── cypher/
│   └── queries.cypher
├── docs/
│   └── ui-preview.svg
├── .env.example
├── .gitignore
├── Dockerfile
├── package.json
├── README.md
├── seed.js
└── server.js
```

## UI preview

See [`docs/ui-preview.svg`](docs/ui-preview.svg).

## Submission checklist

- [ ] Push this repository to GitHub.
- [ ] Add CognoDB credentials only to the deployment environment.
- [ ] Run the seed script against the CognoDB instance.
- [ ] Deploy the application and add the hosted demo URL to the submission email.
- [ ] Record a short walkthrough showing role selection, recommendations and graph exploration.
- [ ] Keep the CognoDB instance running until the hiring team responds.

## Assignment submission

The assignment asks candidates to submit the GitHub repository URL to `hr@wexa.ai` with subject:

`CognoDB Assignment 2 – JAVED AHMAD`

It also asks for a hosted demo link and short screen recording.