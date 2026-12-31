import assert from 'node:assert/strict';
import test from 'node:test';
import { checkServer, checkShard, shardId } from './validate.mjs';

const shard = { name: 'Pins', description: 'Pin messages.', repo: 'https://github.com/someone/geode-shard-pins' };

test('accepts a plain listing and derives the Shard folder', () => {
  assert.deepEqual(checkShard(shard), []);
  assert.deepEqual(checkShard({ ...shard, ref: 'v1.2.0', platforms: ['linux', 'windows'], author: 'Someone' }), []);
  assert.deepEqual(checkShard({ ...shard, repo: 'https://github.com/Cognalite/geode-shard-pins', native: true }), []);
  assert.equal(shardId('https://github.com/someone/geode-shard-Pins.git'), 'pins');
});

test('refuses what Geode or the marketplace would refuse', () => {
  for (const bad of [
    null, [], { ...shard, name: ' ' }, { ...shard, description: 'a\u0000b' }, { ...shard, description: 'x'.repeat(201) },
    { ...shard, repo: 'https://user:pass@github.com/a/b' }, { ...shard, repo: 'git@github.com:a/b.git' }, { ...shard, repo: 'https://github.com/a/geode-shard-web' },
    { ...shard, repo: 'https://github.com/a/My_Shard' }, { ...shard, ref: '-x' }, { ...shard, ref: 'a..b' }, { ...shard, platforms: ['amiga'] }, { ...shard, platforms: [] },
    { ...shard, native: 'yes' }, { ...shard, native: true },
    { ...shard, trust: 'trusted' }, { ...shard, keywords: [] }, { ...shard, stars: 5 },
  ]) assert.notDeepEqual(checkShard(bad), [], JSON.stringify(bad));
});

test('server listings need a published schema, an https endpoint and a slug folder', () => {
  const server = { $schema: 'https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json', remotes: [{ type: 'streamable-http', url: 'https://example.com/mcp' }] };
  assert.deepEqual(checkServer(server, 'example'), []);
  assert.deepEqual(checkServer({ ...server, _meta: { 'io.modelcontextprotocol.registry/publisher-provided': { category: 'search' } } }, 'example'), []);
  assert.notDeepEqual(checkServer({ ...server, _meta: { 'io.modelcontextprotocol.registry/publisher-provided': { category: 'unknown' } } }, 'example'), []);
  assert.notDeepEqual(checkServer(server, 'Example'), []);
  assert.notDeepEqual(checkServer({ ...server, $schema: 'https://evil.example/schema.json' }, 'example'), []);
  assert.notDeepEqual(checkServer({ ...server, remotes: [{ type: 'streamable-http', url: 'http://example.com/mcp' }] }, 'example'), []);
  assert.notDeepEqual(checkServer({ $schema: server.$schema }, 'example'), []);
});
