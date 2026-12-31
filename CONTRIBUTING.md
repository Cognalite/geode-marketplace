# Contributing a listing

Open a pull request against `main`. A maintainer reviews every listing before it is merged, and CI checks the format. Run the same checks locally with `npm ci && npm test` (Node 22 or newer).

By submitting a pull request you agree that your contribution is licensed under [Apache-2.0](LICENSE).

## List a Shard

Add an entry to [`shards.json`](shards.json):

```json
{
  "name": "Pins",
  "description": "Pin messages and find them again from the sidebar.",
  "repo": "https://github.com/you/geode-shard-pins",
  "author": "You"
}
```

| Field | Required | Rules |
|---|---|---|
| `name` | Yes | The name shown in Browse. Geode shows the name from your `SHARD.md` after install. |
| `description` | Yes | One sentence, at most 200 characters. |
| `repo` | Yes | `https://github.com/<owner>/<name>`, public. Geode names the Shard after the repository: `geode-shard-pins` becomes `pins`, so the name without the `geode-shard-` or `shard-` prefix must be lowercase words joined by hyphens and not already listed. |
| `ref` | No | A branch, tag or commit to install instead of the default branch. |
| `platforms` | No | Any of `linux`, `windows`, `macos`, when the Shard does not run everywhere. Your `SHARD.md` still decides at install. |
| `author`, `license`, `homepage` | No | Shown on the site. Geode treats any other field as display text only. |

Do not add `trust`, `keywords`, `pin`, `stars`, `downloads` or `installs`. Geode ignores trust and keywords from a listing, and the site fills in stars itself.

Before you submit, check that:

- the repository root has a format 3 `SHARD.md` and the Shard passes Geode's gate (install it in your own Geode from the repository URL);
- the repository has a license;
- the description says what the Shard does for the owner, not how it is built.

What review covers: that the Shard does what its description says, at the commit we looked at. Later commits are not reviewed here. That is why Geode still reviews the code on the owner's machine and asks before every install and update.

## List an MCP server

Add `servers/<slug>/server.json`, where `<slug>` is lowercase words joined by hyphens. The file is a standard MCP Registry [`server.json`](https://github.com/modelcontextprotocol/registry/blob/main/docs/reference/server-json/generic-server-json.md):

```json
{
  "$schema": "https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json",
  "name": "com.example/mcp",
  "title": "Example",
  "description": "Search your Example workspace.",
  "version": "1.0.0",
  "websiteUrl": "https://example.com",
  "remotes": [{ "type": "streamable-http", "url": "https://mcp.example.com/mcp" }]
}
```

- If the server is already in the [official MCP Registry](https://registry.modelcontextprotocol.io), copy its `name`, `version`, `remotes` and `packages` from there.
- Otherwise `name` is a reverse-DNS name for a domain or GitHub account the publisher controls, such as `com.example/mcp` or `io.github.you/server`.
- `description` is at most 100 characters (a Registry rule).
- Remote URLs and icon URLs must use `https`.
- Geode can install remote `streamable-http` servers over `https`, `npm` packages (run with `npx`) and `pypi` packages (run with `uvx`), all with a fixed version. Other package types and `sse` remotes are listed on the site but cannot be installed from Geode yet.
- Declare every header and environment variable the server needs, and mark secrets with `"isSecret": true`. Never put a real key in a listing.
- Optionally set `_meta["io.modelcontextprotocol.registry/publisher-provided"].category` to one of `search`, `developer`, `productivity`, `design`, `business`, or `automation` so Geode and the website can filter by category.
- To ship an icon, add it to [`icons/`](icons), note its source in `icons/README.md`, and reference it as `https://geode.cognalite.com/marketplace/icons/<file>`.

## Update or remove a listing

Open a pull request with the change. Publishers may ask for their listing to be removed at any time. Maintainers remove listings that stop working, change purpose, or put owners at risk.
