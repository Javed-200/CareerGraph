const $ = (selector) => document.querySelector(selector);
const state = { roles: [], selectedSkills: new Set(), activeRole: null };

async function api(url, options) {
  const response = await fetch(url, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Request failed.");
  return data;
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#039;"
  }[char]));
}

async function boot() {
  try {
    const health = await api("/api/health");
    $("#dbStatus").innerHTML = `<span class="dot" style="background:#4de0c4;box-shadow:0 0 10px #4de0c4"></span> CognoDB connected`;
    const data = await api("/api/roles");
    state.roles = data.roles;
    renderRoles();
    if (state.roles[0]) await selectRole(state.roles[0].slug);
  } catch (error) {
    $("#dbStatus").innerHTML = `<span class="dot" style="background:#ff7b8d;box-shadow:0 0 10px #ff7b8d"></span> Database unavailable`;
    $("#results").innerHTML = `<div class="empty-state"><div class="error">${escapeHtml(error.message)}<br><br>Add your CognoDB credentials to <b>.env</b>, run <b>npm run seed</b>, then reload.</div></div>`;
  }
}

function renderRoles() {
  $("#roleSelect").innerHTML = state.roles.map((role) =>
    `<option value="${escapeHtml(role.slug)}">${escapeHtml(role.name)}</option>`).join("");
  $("#roleSelect").addEventListener("change", (event) => selectRole(event.target.value));
}

async function selectRole(slug) {
  const role = state.roles.find((item) => item.slug === slug);
  state.activeRole = role;
  state.selectedSkills.clear();
  renderRoleInfo();
  renderSkillPicker();
  $("#results").innerHTML = `<div class="empty-state"><div class="empty-icon">✦</div><h3>Ready when you are</h3><p>Choose the skills you already have, then build your path.</p></div>`;
  $("#resultCount").textContent = "—";
}

function renderRoleInfo() {
  const role = state.activeRole;
  $("#roleInfo").innerHTML = role ? `
    <div class="role-title">${escapeHtml(role.name)}</div>
    <div class="role-desc">${escapeHtml(role.description)}</div>
    <span class="role-level">${escapeHtml(role.level)}</span>` : "";
}

function renderSkillPicker() {
  const skills = [...new Set(state.activeRole?.skills || [])];
  $("#skillPicker").innerHTML = skills.map((skill) => `
    <button class="skill-chip ${state.selectedSkills.has(skill.toLowerCase()) ? "selected" : ""}" data-skill="${escapeHtml(skill.toLowerCase())}">
      ${escapeHtml(skill)}
    </button>`).join("") || `<span class="role-desc">No skills found for this role.</span>`;
  document.querySelectorAll(".skill-chip").forEach((button) => {
    button.addEventListener("click", () => {
      const key = button.dataset.skill;
      state.selectedSkills.has(key) ? state.selectedSkills.delete(key) : state.selectedSkills.add(key);
      button.classList.toggle("selected");
    });
  });
}

async function buildPath() {
  const button = $("#recommendBtn");
  button.disabled = true;
  button.innerHTML = "Building graph path…";
  $("#results").innerHTML = `<div class="empty-state"><div class="empty-icon">◌</div><h3>Traversing your graph</h3><p>Finding connected skills and learning resources.</p></div>`;
  try {
    const data = await api("/api/recommendations", {
      method:"POST", headers:{"Content-Type":"application/json"},
      body:JSON.stringify({ roleSlug:state.activeRole.slug, currentSkills:[...state.selectedSkills] })
    });
    renderResults(data.skills);
    await renderGraph();
  } catch (error) {
    $("#results").innerHTML = `<div class="error">${escapeHtml(error.message)}</div>`;
  } finally {
    button.disabled = false;
    button.innerHTML = `Build my path <span>→</span>`;
  }
}

function renderResults(skills) {
  $("#resultCount").textContent = `${skills.length} gap${skills.length === 1 ? "" : "s"}`;
  if (!skills.length) {
    $("#results").innerHTML = `<div class="empty-state"><div class="empty-icon">✓</div><h3>Path complete</h3><p>Your selected skills cover the graph's requirements for this role.</p></div>`;
    return;
  }
  $("#results").innerHTML = `<div class="skill-list">${skills.map((skill, index) => `
    <article class="skill-card">
      <div class="skill-card-top">
        <div><div class="skill-name">${index + 1}. ${escapeHtml(skill.name)}</div><div class="category">${escapeHtml(skill.category)}</div></div>
        <span class="priority">Priority ${escapeHtml(skill.importance)}/5</span>
      </div>
      ${(skill.resources || []).map((r) => `<a class="resource" href="${escapeHtml(r.url)}" target="_blank" rel="noreferrer">${escapeHtml(r.type)} ↗</a>`).join("")}
    </article>`).join("")}</div>`;
}

async function renderGraph() {
  const firstSkill = state.activeRole?.skills?.[0];
  if (!firstSkill) return;
  try {
    const data = await api(`/api/skills/${encodeURIComponent(firstSkill.toLowerCase())}/graph`);
    const graph = data.graph;
    if (!graph?.nodes?.length) throw new Error("No graph neighbors.");
    const width = 900, height = 270, cx = width/2, cy = height/2;
    const positions = graph.nodes.map((node, i) => {
      if (i === 0) return { ...node, x:cx, y:cy };
      const angle = ((i-1) / Math.max(1, graph.nodes.length-1)) * Math.PI * 2;
      const radius = Math.min(145, 80 + graph.nodes.length * 4);
      return { ...node, x:cx + Math.cos(angle)*radius, y:cy + Math.sin(angle)*radius*.72 };
    });
    const lookup = Object.fromEntries(positions.map(n => [n.id,n]));
    const lines = graph.edges.map(edge => {
      const a=lookup[edge.source], b=lookup[edge.target];
      return `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="#33405a" stroke-width="1.5"/>`;
    }).join("");
    $("#graph").innerHTML = `<div class="graph-wrap"><svg class="edges" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none">${lines}</svg>${
      positions.map((node,i)=>`<div class="graph-node ${i===0?"center":""}" style="left:${node.x/width*100}%;top:${node.y/height*100}%">${escapeHtml(node.label)}<small>${escapeHtml(node.category)}</small></div>`).join("")
    }</div>`;
  } catch {
    $("#graph").innerHTML = `<div class="graph-empty">Graph visualization is unavailable for this skill.</div>`;
  }
}

$("#recommendBtn").addEventListener("click", buildPath);
boot();