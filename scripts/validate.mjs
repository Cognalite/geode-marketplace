// Checks shards.json against Geode's Shard index rules and every servers/<slug>/server.json
// against the MCP Registry schema it names. Run: npm test
import { readFile, readdir, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const control = /[\x00-\x1f\x7f]/;
const isText = value => typeof value === 'string' && value.trim() !== '' && !control.test(value);
const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const PLATFORMS = ['linux', 'windows', 'macos'];
const RETIRED = ['customisation', 'web'];
export const CATEGORIES = ['search', 'developer', 'productivity', 'design', 'business', 'automation'];

/** The Shard folder Geode derives from a repository URL. */
export const shardId = repo => repo.split('/').at(-1).replace(/\.git$/i, '').replace(/^(?:geode-shard-|shard-)/i, '').toLowerCase();

/** Problems with one shards.json entry; empty when Geode and the marketplace accept it. */
export function checkShard(entry) {
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return ['must be an object'];
  const problems = [];
  if (!isText(entry.name)) problems.push('name must be non-empty text');
  if (!isText(entry.description)) problems.push('description must be non-empty text');
  else if (entry.description.length > 200) problems.push('description must be at most 200 characters');
  if (typeof entry.repo !== 'string' || !/^https:\/\/github\.com\/[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+$/.test(entry.repo)) problems.push('repo must be https://github.com/<owner>/<name>');
  else {
    const id = shardId(entry.repo);
    if (!slug.test(id) || id.length > 64) problems.push(`repo name gives the Shard folder "${id}", which must be lowercase words joined by hyphens`);
    if (RETIRED.includes(id)) problems.push(`"${id}" is built into Geode and cannot be listed`);
  }
  if (entry.ref !== undefined) {
    const ref = entry.ref;
    if (!isText(ref) || ref.startsWith('-') || /[\s~^:?*\[\\]/.test(ref) || ref.includes('..') || ref.includes('@{') || ref.endsWith('/') || ref.endsWith('.')) problems.push('ref must be a valid branch, tag or commit');
  }
  if (entry.platforms !== undefined && !(Array.isArray(entry.platforms) && entry.platforms.length && entry.platforms.every(item => PLATFORMS.includes(item)))) problems.push(`platforms must list one or more of ${PLATFORMS.join(', ')}`);
  if (entry.native !== undefined) {
    if (typeof entry.native !== 'boolean') problems.push('native must be a boolean');
    else if (entry.native && !/^https:\/\/github\.com\/Cognalite\//i.test(entry.repo ?? '')) problems.push('native is reserved for first-party Cognalite Shards');
  }
  for (const field of ['trust', 'keywords', 'pin']) if (field in entry) problems.push(`${field} is not allowed: Geode ignores it and trust is the owner's choice`);
  for (const field of ['stars', 'downloads', 'installs']) if (field in entry) problems.push(`${field} is filled in by the site build; remove it`);
  return problems;
}

/** Marketplace rules the Registry schema does not cover. */
export function checkServer(server, folder) {
  const problems = [];
  if (!slug.test(folder)) problems.push('folder name must be lowercase words joined by hyphens');
  if (!/^https:\/\/static\.modelcontextprotocol\.io\/schemas\/[0-9-]+\/server\.schema\.json$/.test(server?.$schema ?? '')) problems.push('$schema must be a published MCP Registry server.schema.json URL');
  if (!server?.remotes?.length && !server?.packages?.length) problems.push('needs at least one remote or package');
  for (const remote of server?.remotes ?? []) if (!/^https:\/\//.test(remote.url ?? '')) problems.push(`remote ${remote.url} must use https`);
  for (const icon of server?.icons ?? []) if (!/^https:\/\//.test(icon.src ?? '')) problems.push(`icon ${icon.src} must use https`);
  const category = server?._meta?.['io.modelcontextprotocol.registry/publisher-provided']?.category;
  if (category !== undefined && !CATEGORIES.includes(category)) problems.push(`category must be one of ${CATEGORIES.join(', ')}`);
  return problems;
}

async function main() {
  const root = new URL('../', import.meta.url);
  const errors = [];
  const duplicates = (label, values) => values.forEach((value, index) => { if (values.indexOf(value) !== index) errors.push(`${label}: "${value}" is listed twice`); });

  const shards = JSON.parse(await readFile(new URL('shards.json', root), 'utf8'));
  if (!Array.isArray(shards)) errors.push('shards.json: must be a list');
  else {
    shards.forEach((entry, index) => checkShard(entry).forEach(problem => errors.push(`shards.json entry ${index + 1}: ${problem}`)));
    duplicates('shards.json', shards.map(entry => typeof entry?.repo === 'string' ? shardId(entry.repo) : undefined).filter(Boolean));
  }

  const { default: Ajv } = await import('ajv');
  const { default: addFormats } = await import('ajv-formats');
  const ajv = new Ajv({ allErrors: true, strict: false });
  addFormats(ajv);
  const validators = new Map();
  const names = [];
  const folders = (await readdir(new URL('servers/', root), { withFileTypes: true })).filter(item => item.isDirectory()).map(item => item.name).sort();
  for (const folder of folders) {
    const where = `servers/${folder}/server.json`;
    let server;
    try { server = JSON.parse(await readFile(new URL(`servers/${folder}/server.json`, root), 'utf8')); }
    catch (error) { errors.push(`${where}: ${error.message}`); continue; }
    const problems = checkServer(server, folder);
    problems.forEach(problem => errors.push(`${where}: ${problem}`));
    if (problems.some(problem => problem.startsWith('$schema'))) continue;
    if (!validators.has(server.$schema)) {
      const response = await fetch(server.$schema);
      if (!response.ok) throw new Error(`Could not fetch ${server.$schema}: ${response.status}`);
      validators.set(server.$schema, ajv.compile(await response.json()));
    }
    const validate = validators.get(server.$schema);
    if (!validate(server)) validate.errors.forEach(error => errors.push(`${where}: ${error.instancePath || '/'} ${error.message}`));
    for (const icon of server.icons ?? []) {
      const prefix = 'https://geode.cognalite.com/marketplace/icons/';
      if (typeof icon?.src === 'string' && icon.src.startsWith(prefix)) {
        const file = icon.src.slice(prefix.length);
        try {
          const info = await stat(new URL(`icons/${file}`, root));
          if (!info.isFile() || info.size > 50 * 1024) errors.push(`${where}: icon ${file} must be a file under 50 KB`);
        } catch {
          errors.push(`${where}: icon file icons/${file} is missing`);
        }
      }
    }
    if (typeof server.name === 'string') names.push(server.name);
  }
  duplicates('servers', names);

  if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
  console.log(`OK: ${shards.length} Shards, ${folders.length} MCP servers`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
