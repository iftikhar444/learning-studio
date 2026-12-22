#!/usr/bin/env node
/**
 * new-studio.mjs
 * Build a self-contained learning studio HTML file from a content JSON.
 *
 *   node scripts/new-studio.mjs <content.json> <output.html> [--template path] [--quiet]
 *
 * The template (assets/studio-template.html) holds the whole app: design system,
 * routing, practice, timed exam, paper builder, settings and the design-system tab.
 * This script validates the content, fills the COURSE config, injects the
 * QUESTION_BANK and replaces the static {{TOKEN}} placeholders in the HTML shell.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_TEMPLATE = path.resolve(__dirname, "../assets/studio-template.html");

function printHelp() {
  console.log(`Usage: node new-studio.mjs <content.json> <output.html> [--template path] [--quiet]

  content.json   course metadata + units (mcqs, sqs, lqs), bilingual { en, ur }
  output.html    path of the self-contained studio file to write
  --template     override the template path (default ../assets/studio-template.html)
  --quiet        only print errors and the final line

Example:
  node new-studio.mjs assets/demo-content.json ./computer-basics-studio.html`);
}

const args = process.argv.slice(2);
let templatePath = DEFAULT_TEMPLATE;
let quiet = false;
const positional = [];
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === "--template") templatePath = path.resolve(args[++i] || "");
  else if (a === "--quiet") quiet = true;
  else if (a === "--help" || a === "-h") { printHelp(); process.exit(0); }
  else positional.push(a);
}
const [contentPath, outputPath] = positional;
if (!contentPath || !outputPath) { printHelp(); process.exit(1); }

const errors = [];
const warnings = [];
const fail = (msg) => errors.push(msg);
const warn = (msg) => warnings.push(msg);
const log = (...a) => { if (!quiet) console.log(...a); };

const slugify = (s) => String(s || "").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 64).replace(/-+$/g, "");
const clean = (v) => (typeof v === "string" ? v.trim() : "");
const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);

/* bilingual pair · { en, ur } with ur falling back to en */
function pair(v, where, required) {
  if (v == null || v === "") {
    if (required) fail(`${where}: missing text`);
    return { en: "", ur: "" };
  }
  if (typeof v === "string") return { en: v.trim(), ur: v.trim() };
  if (!isObj(v)) { fail(`${where}: expected a string or { en, ur }`); return { en: "", ur: "" }; }
  const en = clean(v.en);
  const ur = clean(v.ur);
  if (!en && required) fail(`${where}: missing en text`);
  if (en && !ur) { warn(`${where}: no ur text, reusing en`); return { en, ur: en }; }
  if (!en && ur) { warn(`${where}: no en text, reusing ur`); return { en: ur, ur }; }
  return { en, ur };
}

/* key-point lists for long answers · { en: [], ur: [] } */
function pointPair(v, where) {
  if (v == null) { fail(`${where}: missing keyPoints`); return { en: [], ur: [] }; }
  const toList = (x) => (Array.isArray(x) ? x.map((s) => String(s).trim()).filter(Boolean) : typeof x === "string" && x.trim() ? [x.trim()] : []);
  if (typeof v === "string" || Array.isArray(v)) {
    const list = toList(v);
    if (!list.length) fail(`${where}: keyPoints is empty`);
    return { en: list, ur: list };
  }
  const en = toList(v.en);
  let ur = toList(v.ur);
  if (!en.length) fail(`${where}: keyPoints.en is empty`);
  if (!ur.length) { warn(`${where}: keyPoints.ur missing, reusing en`); ur = en.slice(); }
  return { en, ur };
}

/* 1 · read + parse content */
let raw;
try { raw = fs.readFileSync(contentPath, "utf8"); }
catch (e) { console.error(`Cannot read content file: ${contentPath}\n${e.message}`); process.exit(1); }
let content;
try { content = JSON.parse(raw); }
catch (e) { console.error(`Content file is not valid JSON: ${e.message}`); process.exit(1); }
if (!isObj(content)) { console.error("Content file must be a JSON object with course + units."); process.exit(1); }

/* 2 · validate + normalise units */
const seenIds = new Set();
const checkId = (id, where) => {
  if (!id) fail(`${where}: missing id`);
  else if (seenIds.has(id)) fail(`${where}: duplicate id "${id}"`);
  else seenIds.add(id);
};

const unitsIn = Array.isArray(content.units) ? content.units : [];
if (!unitsIn.length) fail("units: at least one unit is required");
const seenUnitIds = new Set();
const units = unitsIn.map((u, ui) => {
  const where = `units[${ui}]`;
  if (!isObj(u)) { fail(`${where}: expected an object`); return null; }
  let uid = Number(u.id);
  if (!Number.isFinite(uid) || uid <= 0) uid = ui + 1;
  if (seenUnitIds.has(uid)) { fail(`${where}: duplicate unit id ${uid}`); }
  seenUnitIds.add(uid);
  const title = pair(u.title, `${where}.title`, true);
  const ref = clean(u.ref != null ? u.ref : u.bookPages);

  const mcqs = (Array.isArray(u.mcqs) ? u.mcqs : []).map((q, i) => {
    const w = `${where}.mcqs[${i}]`;
    if (!isObj(q)) { fail(`${w}: expected an object`); return null; }
    const id = clean(q.id) || `u${uid}-mcq-${i + 1}`;
    checkId(id, w);
    const question = pair(q.q != null ? q.q : q.question, `${w}.q`, true);
    const opts = isObj(q.options) ? q.options : {};
    const options = {};
    ["a", "b", "c", "d"].forEach((k) => {
      options[k] = pair(opts[k], `${w}.options.${k}`, true);
    });
    const answer = clean(q.answer).toLowerCase();
    if (!["a", "b", "c", "d"].includes(answer)) fail(`${w}.answer: must be one of a, b, c, d`);
    const explanation = pair(q.explanation, `${w}.explanation`, false);
    return { id, q: question, options, answer, explanation };
  }).filter(Boolean);

  const sqs = (Array.isArray(u.sqs) ? u.sqs : []).map((q, i) => {
    const w = `${where}.sqs[${i}]`;
    if (!isObj(q)) { fail(`${w}: expected an object`); return null; }
    const id = clean(q.id) || `u${uid}-sq-${i + 1}`;
    checkId(id, w);
    const question = pair(q.q != null ? q.q : q.question, `${w}.q`, true);
    const answer = pair(q.answer, `${w}.answer`, true);
    return { id, q: question, answer };
  }).filter(Boolean);

  const lqs = (Array.isArray(u.lqs) ? u.lqs : []).map((q, i) => {
    const w = `${where}.lqs[${i}]`;
    if (!isObj(q)) { fail(`${w}: expected an object`); return null; }
    const id = clean(q.id) || `u${uid}-lq-${i + 1}`;
    checkId(id, w);
    const question = pair(q.q != null ? q.q : q.question, `${w}.q`, true);
    const keyPoints = pointPair(q.keyPoints != null ? q.keyPoints : q.points, `${w}.keyPoints`);
    return { id, q: question, keyPoints };
  }).filter(Boolean);

  if (!mcqs.length && !sqs.length && !lqs.length) fail(`${where}: no questions`);
  return { id: uid, bookPages: ref, title, mcqs, sqs, lqs };
}).filter(Boolean);

/* 3 · course config */
const c = isObj(content.course) ? content.course : {};
const totalMcq = units.reduce((a, u) => a + u.mcqs.length, 0);
const totalSq = units.reduce((a, u) => a + u.sqs.length, 0);
const totalLq = units.reduce((a, u) => a + u.lqs.length, 0);
const total = totalMcq + totalSq + totalLq;
const code = clean(c.code) || "COURSE-101";
const title = clean(c.title) || "Sample Course";
const brand = clean(c.brand) || title;
const slug = slugify(clean(c.slug) || `${code}-${title}`) || "study-studio";
/* the storage key is interpolated into an inline script, so keep it to safe characters */
const key = clean(c.key).replace(/[^A-Za-z0-9._-]/g, "") || `${slugify(code) || "course"}.studio.v3`;
const course = {
  code,
  title,
  brand,
  studio: clean(c.studio) || `${brand} Studio`,
  brandSub: clean(c.brandSub) || `${code} Studio`,
  edition: clean(c.edition) || `${code} · Course reader`,
  paperTitle: clean(c.paperTitle) || `${code} ${title} · Practice Paper`,
  paperInst: clean(c.paperInst) || `${code} · ${title}`,
  posterFoot: clean(c.posterFoot) || "Practice bank · model answers · timed mocks",
  desc: clean(c.desc) || `${code} ${title}: a calm, focused study studio with ${total} bilingual practice questions, timed exams and progress insights.`,
  key,
  slug
};

/* 4 · em dash guard (house rule: no em dashes in any copy or content) */
const serialized = JSON.stringify({ course, units });
const emCount = (serialized.match(/\u2014/g) || []).length;
if (emCount) fail(`Found ${emCount} em dash character(s) in the content. Replace them with commas, colons or a middle dot (·).`);

if (errors.length) {
  console.error(`Content check failed (${errors.length}):`);
  errors.forEach((e) => console.error("  - " + e));
  process.exit(1);
}

/* 5 · read template + inject */
let tpl;
try { tpl = fs.readFileSync(templatePath, "utf8"); }
catch (e) { console.error(`Cannot read template: ${templatePath}\n${e.message}`); process.exit(1); }

const COURSE_RE = /\/\* @course:start \*\/[\s\S]*?\/\* @course:end \*\//;
const BANK_RE = /\/\* @bank:start \*\/[\s\S]*?\/\* @bank:end \*\//;
if (!COURSE_RE.test(tpl)) { console.error("Template is missing the /* @course:start */ … /* @course:end */ block."); process.exit(1); }
if (!BANK_RE.test(tpl)) { console.error("Template is missing the /* @bank:start */ … /* @bank:end */ block."); process.exit(1); }

/* fill the static {{TOKEN}} placeholders first, so course content can never be mistaken for a token */
const escHtml = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const tokens = {
  CODE: course.code,
  TITLE: course.title,
  BRAND: course.brand,
  STUDIO: course.studio,
  BRAND_SUB: course.brandSub,
  EDITION: course.edition,
  DESC: course.desc,
  PAPER_TITLE: course.paperTitle,
  PAPER_INST: course.paperInst,
  POSTER_FOOT: course.posterFoot,
  KEY: course.key,
  SLUG: course.slug
};
let filled = tpl;
for (const [k, v] of Object.entries(tokens)) {
  filled = filled.split(`{{${k}}}`).join(escHtml(v));
}
const leftoverTpl = filled.match(/\{\{[A-Z0-9_]+\}\}/g);
if (leftoverTpl) {
  console.error(`Template still has unresolved placeholders: ${[...new Set(leftoverTpl)].join(", ")}`);
  process.exit(1);
}

/* then inject the course config and the question bank */
const out = filled
  .replace(COURSE_RE, () => `/* @course:start */\nconst COURSE = ${JSON.stringify(course, null, 2)};\n/* @course:end */`)
  .replace(BANK_RE, () => `/* @bank:start */\nconst QUESTION_BANK = ${JSON.stringify(units)};\n/* @bank:end */`);

/* 6 · write */
fs.mkdirSync(path.dirname(path.resolve(outputPath)), { recursive: true });
fs.writeFileSync(outputPath, out, "utf8");
const kb = (Buffer.byteLength(out, "utf8") / 1024).toFixed(0);
const outDash = (out.match(/\u2014/g) || []).length;

warnings.forEach((w) => console.warn("  ! " + w));
const pl = (n, one, many) => `${n} ${n === 1 ? one : many}`;
log(`Built ${path.resolve(outputPath)} (${kb} KB)`);
log(`  ${course.studio} · ${course.code} ${course.title}`);
log(`  ${pl(units.length, "unit", "units")} · ${pl(totalMcq, "MCQ", "MCQs")} · ${totalSq} short · ${totalLq} long · ${total} questions`);
if (outDash) console.warn(`  ! Output contains ${outDash} em dash(es), check template copy.`);
console.log(`OK ${pl(units.length, "unit", "units")}, ${total} questions, ${kb} KB`);
