#!/usr/bin/env node
// Builds the ChatGPT plugin package: dist/myteampoint-openai-<version>.zip
//
//   npm run build:openai            build and check
//   npm run build:openai -- --check check only, write nothing
//
// The ZIP holds plugin.json, mcp.json, skills/ (the shared skills of this
// repository copied in, plus get-started) and assets/. Nothing else.
// No dependencies: Node 20 or newer.
import { deflateRawSync, crc32 } from 'node:zlib';
import { readFileSync, readdirSync, statSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const checkOnly = process.argv.includes('--check');

/** Every file under a folder, as forward-slash paths relative to it, sorted. */
function walk(dir, prefix = '') {
  const out = [];
  for (const name of readdirSync(dir).sort()) {
    const full = join(dir, name);
    const rel = prefix ? posix.join(prefix, name) : name;
    if (statSync(full).isDirectory()) out.push(...walk(full, rel));
    else out.push(rel);
  }
  return out;
}

// 1. Collect the files of the package.
const files = new Map();
files.set('plugin.json', readFileSync(join(here, 'plugin.json')));
files.set('mcp.json', readFileSync(join(here, 'mcp.json')));
for (const rel of walk(join(root, 'skills'))) files.set(`skills/${rel}`, readFileSync(join(root, 'skills', rel)));
for (const rel of walk(join(here, 'skills'))) {
  if (files.has(`skills/${rel}`)) fail(`openai/skills/${rel} would overwrite the shared skill of the same name`);
  files.set(`skills/${rel}`, readFileSync(join(here, 'skills', rel)));
}
for (const rel of walk(join(here, 'assets'))) files.set(`assets/${rel}`, readFileSync(join(here, 'assets', rel)));

// 2. Check them.
const problems = [];
const warnings = [];
function fail(message) {
  console.error(`build:openai failed: ${message}`);
  process.exit(1);
}
const need = (ok, message) => { if (!ok) problems.push(message); };

const plugin = JSON.parse(files.get('plugin.json').toString('utf8'));
const mcp = JSON.parse(files.get('mcp.json').toString('utf8'));
const openai = plugin.extensions?.['com.openai'] ?? {};
const ui = openai.interface ?? {};
const text = (name) => files.get(name).toString('utf8');
const isHttps = (u) => {
  try {
    const url = new URL(u);
    return url.protocol === 'https:' && !url.username && !url.password && !url.hash;
  } catch {
    return false;
  }
};

// Layout: only the four top-level entries, no hooks, no app references.
for (const name of files.keys()) {
  need(/^(plugin\.json|mcp\.json|skills\/[a-z0-9-]+\/SKILL\.md|assets\/[a-z0-9-]+\.(png|svg|webp|jpe?g))$/.test(name), `unexpected file in the package: ${name}`);
}
need(!openai.hooks && !plugin.hooks, 'hooks are not allowed in a public submission');
need(!openai.apps && !plugin.apps, 'app references (.app.json) are not allowed');

// Manifest fields and limits (developers.openai.com/plugins/deploy/submission).
need(typeof plugin.$schema === 'string', 'plugin.json needs $schema');
need(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(plugin.name ?? '') && plugin.name.length <= 64, 'name: lowercase letters, numbers and single hyphens, 64 at most');
need(/^\d+\.\d+\.\d+$/.test(plugin.version ?? ''), 'version must be semantic, such as 1.0.0');
need((plugin.description ?? '').length <= 4000, 'description is over 4000 characters');
need((plugin.keywords ?? []).length <= 25, 'more than 25 keywords');
const limit = (field, max) => need(typeof ui[field] === 'string' && ui[field].length > 0 && ui[field].length <= max, `interface.${field} is required, ${max} characters at most`);
limit('displayName', 30);
limit('shortDescription', 30);
limit('longDescription', 4000);
limit('developerName', 80);
limit('category', 80);
need(!/\b(mcp|plugin)\b/i.test(ui.displayName ?? ''), 'displayName must not append MCP or Plugin');
for (const field of ['websiteURL', 'supportURL', 'privacyPolicyURL', 'termsOfServiceURL']) {
  need(isHttps(ui[field]) && ui[field].length <= 1024, `interface.${field} must be an https address`);
  need(new URL(ui[field] ?? 'https://x').hostname === 'myteampoint.com', `interface.${field} must be on myteampoint.com`);
}
const prompts = [].concat(ui.defaultPrompt ?? []);
need(prompts.length >= 1 && prompts.length <= 3 && prompts.every((p) => typeof p === 'string' && p.length <= 128) && new Set(prompts).size === prompts.length, 'defaultPrompt: one to three different prompts of 128 characters at most');
for (const field of ['brandColor', 'brandColorDark']) need(ui[field] === undefined || /^#[0-9A-Fa-f]{6}$/.test(ui[field]), `interface.${field} must be #RRGGBB`);
need(!('test_credentials' in (openai.review ?? {})) && !('reviewer_instructions' in (openai.review ?? {})), 'the reviewer login and instructions never go in the package');

// Icons: referenced, present, square, at least 48 pixels.
function pngSize(buf) {
  if (buf.length < 24 || buf.readUInt32BE(0) !== 0x89504e47) return null;
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}
/** An SVG's size from its square viewBox; no script, no outside reference. */
function svgSize(buf) {
  const svg = buf.toString('utf8');
  if (/<script|href=|url\(/i.test(svg)) return null;
  const box = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svg);
  return box ? { width: Number(box[1]), height: Number(box[2]) } : null;
}
for (const field of ['composerIcon', 'composerIconDark', 'logo', 'logoDark']) {
  const ref = ui[field];
  if (!ref) {
    need(field !== 'logo', 'interface.logo is required');
    continue;
  }
  need(ref.startsWith('./assets/'), `interface.${field} must start with ./assets/`);
  const buf = files.get(ref.slice(2));
  if (!buf) {
    problems.push(`interface.${field} names a missing file: ${ref}`);
    continue;
  }
  need(buf.length <= 5 * 1024 * 1024, `${ref} is over 5 MiB`);
  const size = ref.endsWith('.svg') ? svgSize(buf) : pngSize(buf);
  need(size && size.width === size.height && size.width >= 48 && size.width <= 4096, `${ref} must be a square PNG or SVG of 48 to 4096 pixels`);
}

// Skills: a valid header each, get-started present, none names one AI product.
const skillNames = [...files.keys()].filter((n) => n.startsWith('skills/')).map((n) => n.split('/')[1]);
need(skillNames.includes('get-started'), 'skills/get-started/SKILL.md is required');
need(openai.onboardingSkill === './skills/get-started/SKILL.md', 'onboardingSkill must point at ./skills/get-started/SKILL.md');
for (const name of skillNames) {
  const body = text(`skills/${name}/SKILL.md`);
  const header = /^---\n([\s\S]*?)\n---\n/.exec(body.replace(/\r\n/g, '\n'));
  need(header && new RegExp(`^name: ${name}$`, 'm').test(header[1]) && /^description: \S.{20,}$/m.test(header[1]), `skills/${name}/SKILL.md needs name and description in its header`);
  need(!/\b(claude|anthropic|copilot)\b/i.test(body), `skills/${name}/SKILL.md names one AI product`);
}

// mcp.json: exactly one server, streamable-http, https, browser sign-in with CIMD, no key.
const servers = Object.entries(mcp.mcpServers ?? {});
need(servers.length === 1, 'mcp.json must name exactly one server');
if (servers.length === 1) {
  const server = servers[0][1];
  const auth = server.extensions?.['com.openai']?.auth ?? {};
  need(server.type === 'streamable-http', 'the server type must be streamable-http');
  need(server.url === 'https://api.myteampoint.com/mcp', 'the server address must be https://api.myteampoint.com/mcp');
  need(!server.headers || Object.keys(server.headers).length === 0, 'no headers: a public server cannot carry a key');
  need(auth.type === 'oauth', 'auth.type must be oauth');
  need(isHttps(auth.authorizationUrl) && isHttps(auth.tokenUrl), 'authorizationUrl and tokenUrl must be https');
  need(auth.client?.mode === 'cimd', 'client.mode must be cimd');
  need(!auth.client?.clientSecret && !auth.clientSecret, 'no client secret in the package');
}

// Review material: five positive cases, three negative, release notes.
const cases = openai.review?.test_cases ?? {};
need(Array.isArray(cases.positive) && cases.positive.length >= 5, 'five positive test cases are required');
need(Array.isArray(cases.negative) && cases.negative.length >= 3, 'three negative test cases are required');
for (const c of cases.positive ?? []) need(c.description && c.prompt && typeof c.tools_triggered === "string" && c.tools_triggered.trim() && c.expected_behavior, `positive case "${c.prompt}" needs description, prompt, tools_triggered and expected_behavior`);
for (const c of cases.negative ?? []) need(c.description && c.prompt, `negative case "${c.prompt}" needs description and prompt`);
need(typeof openai.publication?.release_notes === 'string' && openai.publication.release_notes.length > 20, 'publication.release_notes is required');
const video = openai.review?.demo_recording_url ?? '';
if (!video) warnings.push('review.demo_recording_url is empty: set it before the upload, or enter it in the dashboard');
else need(isHttps(video), 'review.demo_recording_url must be an https address');

// Listing words their rules forbid, and anything that looks like a secret or a non-https address.
const listing = [plugin.description, ui.shortDescription, ui.longDescription, ...prompts, openai.publication?.release_notes ?? ''].join('\n');
const banned = /\b(price|pricing|priced|free|trial|discount|coupon|promo(tion)?|cheap(er|est)?|\$\d|best|better than|unlike|compared (to|with)|versus|vs\.?|number one|#1|leading|official)\b/i;
const hit = banned.exec(listing);
need(!hit, `the listing text has a word their rules forbid: "${hit?.[0]}"`);
for (const [name, buf] of files) {
  if (name.startsWith('assets/') && !name.endsWith('.svg')) continue;
  const body = buf.toString('utf8');
  // The SVG namespace is a name, not an address anything loads.
  need(!/http:\/\//.test(body.replaceAll('http://www.w3.org/2000/svg', '')), `${name} has an address that is not https`);
  need(!/(sk-[A-Za-z0-9]{20,}|-----BEGIN [A-Z ]*PRIVATE KEY|password\s*[:=]|secret\s*[:=]|bearer\s+[A-Za-z0-9._-]{20,}|api[_-]?key\s*[:=])/i.test(body), `${name} has something that looks like a secret`);
  need(!/test_credentials|reviewer_instructions/.test(body), `${name} names a field the package may not carry`);
  need(!/[\u2013\u2014]/.test(body), `${name} has a long dash`);
}

for (const w of warnings) console.warn(`warning: ${w}`);
if (problems.length) {
  for (const p of problems) console.error(`- ${p}`);
  fail(`${problems.length} problem(s)`);
}

// 3. Write the ZIP (deflate, fixed dates, sorted names: the same input gives the same file).
function zip(entries) {
  const parts = [];
  const central = [];
  let offset = 0;
  const date = ((2026 - 1980) << 9) | (1 << 5) | 1;
  for (const [name, data] of entries) {
    const nameBuf = Buffer.from(name, 'utf8');
    const packed = deflateRawSync(data, { level: 9 });
    const crc = crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(8, 8);
    local.writeUInt16LE(0, 10);
    local.writeUInt16LE(date, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(packed.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    parts.push(local, nameBuf, packed);
    const head = Buffer.alloc(46);
    head.writeUInt32LE(0x02014b50, 0);
    head.writeUInt16LE(20, 4);
    head.writeUInt16LE(20, 6);
    head.writeUInt16LE(0x0800, 8);
    head.writeUInt16LE(8, 10);
    head.writeUInt16LE(0, 12);
    head.writeUInt16LE(date, 14);
    head.writeUInt32LE(crc, 16);
    head.writeUInt32LE(packed.length, 20);
    head.writeUInt32LE(data.length, 24);
    head.writeUInt16LE(nameBuf.length, 28);
    head.writeUInt32LE(offset, 42);
    central.push(head, nameBuf);
    offset += 30 + nameBuf.length + packed.length;
  }
  const centralBuf = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralBuf.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, centralBuf, end]);
}

const names = [...files.keys()].sort();
console.log(`${names.length} files, ${skillNames.length} skills, ${cases.positive.length} positive and ${cases.negative.length} negative cases: all checks passed.`);
if (!checkOnly) {
  const out = join(root, 'dist', `myteampoint-openai-${plugin.version}.zip`);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, zip(names.map((n) => [n, files.get(n)])));
  console.log(`wrote ${out}`);
}
