#!/usr/bin/env node
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const SKILLS_DIR = path.join(ROOT, ".kilo", "skills");
const CATALOG_PATH = path.join(ROOT, ".kilo", "catalog.json");
const ROOT_README = path.join(ROOT, "README.md");
const KILO_README = path.join(ROOT, ".kilo", "README.md");

const errors = [];
const warnings = [];
const fail = (message) => errors.push(message);

const FIELDS = [
  "id",
  "name",
  "version",
  "status",
  "category",
  "appliesTo",
  "lastReviewed",
  "owner",
  "dependsOn",
  "conflictsWith",
  "tags",
];

const REQUIRED_SECTIONS = [
  { name: "Thông tin skill", headings: ["## Thông tin skill"] },
  { name: "Khi nào dùng", headings: ["## Khi nào dùng"] },
  { name: "Khi KHÔNG dùng", headings: ["## Khi KHÔNG dùng"] },
  { name: "Mục tiêu", headings: ["## Mục tiêu"] },
  {
    name: "Nguyên tắc cốt lõi",
    headings: [
      "## Nguyên tắc cốt lõi",
      "## Nguyên tắc gốc",
      "## Nguyên tắc và mặc định",
    ],
  },
  { name: "Quy tắc chi tiết", headings: ["## Quy tắc chi tiết"] },
  {
    name: "Checklist áp dụng",
    headings: ["## Checklist áp dụng", "## Definition of done"],
  },
  { name: "Anti-patterns", headings: ["## Anti-patterns"] },
  { name: "Mẫu nhanh", headings: ["## Mẫu nhanh", "## Mẫu nhanh CSS"] },
  {
    name: "Lưu ý / Ghi chú",
    headings: ["## Lưu ý / Ghi chú", "## Lưu ý", "## Bảo trì"],
  },
  { name: "Tham chiếu", headings: ["## Tham chiếu"] },
];

const SECTION_ORDER = [
  "Thông tin skill",
  "Khi nào dùng",
  "Khi KHÔNG dùng",
  "Mục tiêu",
  "Nguyên tắc cốt lõi",
  "Quy tắc chi tiết",
  "Checklist áp dụng",
  "Anti-patterns",
  "Mẫu nhanh",
  "Lưu ý / Ghi chú",
  "Tham chiếu",
];

const SECTION_ALIASES = {
  "Nguyên tắc cốt lõi": [
    "## Nguyên tắc cốt lõi",
    "## Nguyên tắc gốc",
    "## Nguyên tắc và mặc định",
  ],
  "Checklist áp dụng": ["## Checklist áp dụng", "## Definition of done"],
  "Mẫu nhanh": ["## Mẫu nhanh", "## Mẫu nhanh CSS"],
  "Lưu ý / Ghi chú": ["## Lưu ý / Ghi chú", "## Lưu ý", "## Bảo trì"],
};

const BAD_TEXT = /[\u4E00-\u9FFF\u3040-\u30FF\uAC00-\uD7AF]|â€|Ãƒ|ï¿½/g;

const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function lineOf(text, index) {
  return text.slice(0, index).split("\n").length;
}

let catalog;
try {
  catalog = readJson(CATALOG_PATH);
} catch (error) {
  console.error(`FAIL: cannot parse ${CATALOG_PATH}: ${error.message}`);
  process.exit(1);
}

const skills = Array.isArray(catalog.skills) ? catalog.skills : [];
if (skills.length === 0) fail("catalog.json contains no skills");

const ids = new Set();
const dependencyGraph = new Map();

for (const skill of skills) {
  if (ids.has(skill.id)) fail(`Duplicate skill id in catalog: ${skill.id}`);
  ids.add(skill.id);

  const dir = path.join(SKILLS_DIR, skill.id);
  const metaPath = path.join(dir, "meta.json");
  const skillPath = path.join(dir, "SKILL.md");

  if (!fs.existsSync(metaPath)) {
    fail(`${skill.id}: missing meta.json`);
    continue;
  }
  if (!fs.existsSync(skillPath)) {
    fail(`${skill.id}: missing SKILL.md`);
    continue;
  }

  let meta;
  try {
    meta = readJson(metaPath);
  } catch (error) {
    fail(`${skill.id}: cannot parse meta.json: ${error.message}`);
    continue;
  }

  if (meta.id !== skill.id) fail(`${skill.id}: meta.id (${meta.id}) does not match directory/catalog`);
  if (!/^\d+\.\d+\.\d+$/.test(meta.version || "")) fail(`${skill.id}: invalid version "${meta.version}"`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(meta.lastReviewed || "")) {
    fail(`${skill.id}: invalid lastReviewed "${meta.lastReviewed}"`);
  } else if (Number.isNaN(Date.parse(`${meta.lastReviewed}T00:00:00Z`))) {
    fail(`${skill.id}: lastReviewed is not a valid date`);
  }
  if (!["stable", "draft", "deprecated"].includes(meta.status)) {
    fail(`${skill.id}: invalid status "${meta.status}"`);
  }

  for (const field of FIELDS) {
    if (!same(meta[field], skill[field])) {
      fail(
        `${skill.id}: ${field} mismatch\n  meta:   ${JSON.stringify(meta[field] ?? null)}\n  catalog: ${JSON.stringify(skill[field] ?? null)}`
      );
    }
  }

  const text = fs.readFileSync(skillPath, "utf8");
  for (const section of REQUIRED_SECTIONS) {
    if (!section.headings.some((heading) => text.includes(heading))) {
      fail(`${skill.id}: missing required section "${section.name}"`);
    }
  }

  const positions = SECTION_ORDER.map((name) => {
    const headings = SECTION_ALIASES[name] || [`## ${name}`];
    let found = -1;
    for (const heading of headings) {
      const index = text.indexOf(heading);
      if (index !== -1 && (found === -1 || index < found)) found = index;
    }
    return { name, index: found };
  });
  const present = positions.filter((position) => position.index !== -1);
  for (let i = 1; i < present.length; i++) {
    if (present[i].index < present[i - 1].index) {
      fail(
        `${skill.id}: section order: "${present[i - 1].name}" appears before "${present[i].name}"`
      );
    }
  }

  for (const match of text.matchAll(BAD_TEXT)) {
    fail(
      `${skill.id}: SKILL.md line ${lineOf(text, match.index)} contains non-Vietnamese/invalid character ${JSON.stringify(match[0])}`
    );
  }

  dependencyGraph.set(skill.id, skill.dependsOn || []);
}

const dirs = fs
  .readdirSync(SKILLS_DIR, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && entry.name !== "_template")
  .map((entry) => entry.name);

for (const dir of dirs) {
  if (!ids.has(dir)) fail(`${dir}: directory exists but is not listed in catalog.json`);
}

for (const id of ids) {
  if (!dirs.includes(id)) fail(`${id}: catalog entry has no skill directory`);
}

for (const [id, dependsOn] of dependencyGraph) {
  for (const dependency of dependsOn) {
    if (!ids.has(dependency)) fail(`${id}: missing dependency "${dependency}"`);
  }
}

const state = new Map();
let cycle = null;
function visit(node, trail) {
  if (state.get(node) === 1) {
    cycle = [...trail, node];
    return true;
  }
  if (state.get(node) === 2) return false;
  state.set(node, 1);
  for (const dependency of dependencyGraph.get(node) || []) {
    if (visit(dependency, [...trail, node])) return true;
  }
  state.set(node, 2);
  return false;
}
for (const id of ids) {
  if (visit(id, [])) break;
}
if (cycle) fail(`Dependency cycle: ${cycle.join(" -> ")}`);

const rootReadme = fs.readFileSync(ROOT_README, "utf8");
const kiloReadme = fs.readFileSync(KILO_README, "utf8");
for (const id of ids) {
  if (!rootReadme.includes(id)) fail(`README.md: missing skill id "${id}"`);
  if (!kiloReadme.includes(id)) fail(`.kilo/README.md: missing skill id "${id}"`);
}

if (errors.length > 0) {
  console.error(`FAIL: ${errors.length} problem(s) found`);
  for (const error of errors) console.error(` - ${error}`);
  process.exit(1);
}

if (warnings.length > 0) {
  console.warn(`WARN: ${warnings.length} warning(s)`);
  for (const warning of warnings) console.warn(` - ${warning}`);
}

console.log(`OK: ${skills.length} skills validated (catalog/meta/sections/deps/readmes).`);