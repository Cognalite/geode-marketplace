# Geode Marketplace

The listings behind [geode.cognalite.com/marketplace](https://geode.cognalite.com/marketplace): Shards and MCP servers that Geode offers to install.

- [`shards.json`](shards.json) lists Shards for the web marketplace and Geode's Community Shard index (entries marked `"native": true` appear on the website and ship via Geode's pinned `native-shards.json`, so they are omitted from `/marketplace/shards.json`).
- [`servers/`](servers) holds one [MCP Registry](https://github.com/modelcontextprotocol/registry) `server.json` per MCP server. The site serves them through the Registry's read API at `https://geode.cognalite.com/v0.1/servers`.
- [`icons/`](icons) holds listing icons, published at `https://geode.cognalite.com/marketplace/icons/`.

Listings are curated: every change is a pull request that a maintainer reviews. A merged pull request appears on the site within a few minutes. To add or update a listing, read [CONTRIBUTING.md](CONTRIBUTING.md).

A listing is not a safety guarantee. Geode treats the Shard index as an Unknown source, so it reviews a Shard's code and asks you before installing it, and it always shows what an MCP server will run or contact before adding it.

## License

The listing data and scripts are licensed under [Apache-2.0](LICENSE). Names and icons of listed products belong to their owners and only identify those products ([icons/README.md](icons/README.md)).
