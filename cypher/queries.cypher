// 1) Role overview
MATCH (r:Role)-[:REQUIRES]->(s:Skill)
RETURN r.name, collect(s.name) AS skills
ORDER BY r.name;

// 2) Multi-hop: discover skills reachable through prerequisite chains.
// This is a graph-native traversal across up to 2 prerequisite hops.
MATCH (r:Role {slug: $roleSlug})-[:REQUIRES]->(target:Skill)
MATCH (target)-[:PREREQUISITE_OF*0..2]->(related:Skill)
RETURN DISTINCT related.name, related.category
ORDER BY related.name;

// 3) Personalized recommendation.
// Find required skills and their prerequisite descendants, then remove skills
// already known by the candidate.
MATCH (r:Role {slug: $roleSlug})-[:REQUIRES]->(target:Skill)
OPTIONAL MATCH (target)-[:PREREQUISITE_OF*0..2]->(downstream:Skill)
WITH target, collect(DISTINCT downstream) + target AS candidates
UNWIND candidates AS skill
WITH DISTINCT skill
WHERE NOT toLower(skill.slug) IN $currentSkills
OPTIONAL MATCH (skill)-[:HAS_RESOURCE]->(res:Resource)
RETURN skill.name, skill.category, skill.importance,
       collect(DISTINCT {title:res.title, url:res.url}) AS resources
ORDER BY skill.importance DESC, skill.name;

// 4) Relationally awkward question:
// "What can I learn next that connects to this skill within two relationship hops?"
MATCH (center:Skill {slug: $skillSlug})
MATCH p=(center)-[:PREREQUISITE_OF*1..2]-(neighbor:Skill)
RETURN center.name AS center, neighbor.name AS connectedSkill,
       length(p) AS hops
ORDER BY hops, connectedSkill;