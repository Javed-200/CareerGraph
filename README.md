# CareerGraph — CognoDB Graph Database Application

CareerGraph is a web application that helps users find the skills they need to develop for a target software career. It uses CognoDB as a graph database to connect roles, skills, prerequisites, and learning resources.

Built for the **Wexa AI CognoDB Take-Home Assignment**.

## How It Works

1. Select a target role.
2. Select the skills you already know.
3. CareerGraph checks the role's required skills and their prerequisites.
4. Skills that are still missing are shown as recommendations.
5. Related learning resources can be viewed for recommended skills.
6. The graph explorer shows how skills are connected.

## Graph Data Model

```mermaid
graph LR
  Role -->|REQUIRES| Skill
  Skill -->|PREREQUISITE_OF| Skill
  Skill -->|HAS_RESOURCE| Resource
```

### Nodes

* `Role` — target career, level, and description
* `Skill` — skill name, category, and importance
* `Resource` — learning resource title, URL, and type

### Relationships

* `(:Role)-[:REQUIRES]->(:Skill)`
* `(:Skill)-[:PREREQUISITE_OF]->(:Skill)`
* `(:Skill)-[:HAS_RESOURCE]->(:Resource)`

## Tech Stack

* Node.js
* Express.js
* CognoDB
* Neo4j JavaScript Driver
* HTML, CSS, JavaScript
* Docker

## Architecture

```text
Browser
   │
   ▼
Express API
   │
   ▼
Neo4j JavaScript Driver
   │
   ▼
CognoDB
```

The database connection is handled in `src/db.js`, while the frontend is inside `public/`.

## Main Graph Query

The recommendation system uses graph traversal to find required skills and their prerequisites:

```cypher
MATCH (r:Role {slug: $roleSlug})-[:REQUIRES]->(target:Skill)
OPTIONAL MATCH (target)-[:PREREQUISITE_OF*0..2]->(downstream:Skill)
```

The role slug and current skills are passed as parameters to the database instead of being directly inserted into the query.

## Project Structure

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

## Local Setup

### 1. Configure CognoDB

Create a CognoDB instance and get the connection details.

Create a `.env` file in the project root:

```env
COGNODB_URI=bolt+s://<your-instance-host>
COGNODB_USER=cognodb
COGNODB_PASSWORD=your-generated-password
PORT=3000
```

Do not commit `.env` to GitHub.

### 2. Install Dependencies

```bash
npm install
```

### 3. Seed the Database

```bash
npm run seed
```

This creates the required graph data, including roles, skills, prerequisites, and learning resources.

> The seed script clears the existing graph before inserting the sample data.

### 4. Start the Application

```bash
npm start
```

Open:

```text
http://localhost:3000
```

For development:

```bash
npm run dev
```

## API

### `GET /api/health`

Checks the database connection.

### `GET /api/roles`

Returns the available target roles and their required skills.

### `GET /api/roles/:slug`

Returns details for a specific role.

### `POST /api/recommendations`

Example request:

```json
{
  "roleSlug": "fullstack-developer",
  "currentSkills": ["html", "css", "javascript"]
}
```

Returns the missing skills based on the selected role and existing skills.

### `GET /api/skills/:slug/graph`

Returns the graph data connected to a skill.

## Deployment

The project includes a `Dockerfile` and can be deployed to a container-based hosting platform.

Set these environment variables on the deployment platform:

```text
COGNODB_URI
COGNODB_USER
COGNODB_PASSWORD
NODE_ENV=production
```

Build:

```bash
npm ci
```

Start:

```bash
npm start
```

## Submission

**Assignment:** CognoDB Assignment 2
**Candidate:** JAVED AHMAD

The final submission includes:

* GitHub repository
* Hosted application
* Short walkthrough video
* CognoDB instance with the seeded graph data
