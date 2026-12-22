import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import { after, before, test } from "node:test";

import { problemsOf, readSource } from "../lib/catalog.mjs";
import { applyChange, decide, probe, readRegistry } from "../lib/registry.mjs";

const notion = {
  slug: "notion",
  name: "Notion",
  url: "https://mcp.notion.example/mcp",
  signIn: true,
  registry: "com.notion/mcp",
};

const remote = (url, more = {}) => ({ type: "streamable-http", url, ...more });
const record = (...remotes) => ({ version: "2.0.0", status: "active", remotes });
const browser = async () => "browser";

let server;
let base;

before(async () => {
  server = createServer((request, response) => {
    if (request.url === "/v0/servers/com.notion%2Fmcp/versions/latest") {
      response.setHeader("content-type", "application/json");

      return response.end(
        JSON.stringify({
          server: { name: "com.notion/mcp", version: "2.0.0", remotes: [remote(notion.url)] },
          _meta: { "io.modelcontextprotocol.registry/official": { status: "active" } },
        }),
      );
    }

    if (request.url === "/open") return response.end("{}");

    if (request.url === "/oauth") {
      response.writeHead(401, { "www-authenticate": `Bearer resource_metadata="${base}/meta"` });

      return response.end();
    }

    if (request.url === "/moved") {
      response.writeHead(307, { location: "/open" });

      return response.end();
    }

    response.writeHead(404).end();
  });

  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  base = `http://127.0.0.1:${server.address().port}`;
});

after(() => server.close());

test("reads one server from the registry, and nothing for an unknown one", async () => {
  assert.deepEqual(await readRegistry("com.notion/mcp", base), record(remote(notion.url)));
  assert.equal(await readRegistry("com.unknown/mcp", base), null);
});

test("tells an open server, a browser sign-in and anything else apart", async () => {
  assert.equal(await probe(`${base}/open`), "none");
  assert.equal(await probe(`${base}/oauth`), "browser");
  assert.equal(await probe(`${base}/moved`), "failed");
  assert.equal(await probe(`${base}/missing`), "failed");
});

test("never switches to a sibling while the current address is listed", async () => {
  assert.deepEqual(
    await decide(
      notion,
      record(remote("https://mcp.notion.example/mcp/readonly"), remote(`${notion.url}/`)),
      browser,
    ),
    { type: "none" },
  );
});

test("publishes the one new address on the same host, ignoring SSE", async () => {
  assert.deepEqual(
    await decide(
      notion,
      record(
        { type: "sse", url: "https://mcp.notion.example/sse" },
        remote("https://mcp.notion.example/v2/mcp"),
      ),
      browser,
    ),
    { type: "publish", change: { url: "https://mcp.notion.example/v2/mcp", signIn: true } },
  );
});

for (const [name, remotes, check, change] of [
  [
    "a new host",
    [remote("https://notion.other/mcp")],
    browser,
    { url: "https://notion.other/mcp", signIn: true },
  ],
  [
    "a new port",
    [remote("https://mcp.notion.example:8443/mcp")],
    browser,
    { url: "https://mcp.notion.example:8443/mcp", signIn: true },
  ],
  [
    "several new addresses on the host",
    [remote("https://mcp.notion.example/v2"), remote("https://mcp.notion.example/v3")],
    browser,
    { url: "https://mcp.notion.example/v2", signIn: true },
  ],
  [
    "a new address without the sign-in",
    [remote("https://mcp.notion.example/v2")],
    async () => "none",
    { url: "https://mcp.notion.example/v2", signIn: false },
  ],
  [
    "a new address that doesn't work",
    [remote("https://mcp.notion.example/v2")],
    async () => "failed",
    { url: "https://mcp.notion.example/v2", signIn: true },
  ],
  [
    "a required key",
    [remote(notion.url, { headers: [{ name: "Authorization", isRequired: true, isSecret: true }] })],
    browser,
    null,
  ],
])
  test(`asks for a review of ${name}`, async () => {
    const decision = await decide(notion, record(...remotes), check);

    assert.equal(decision.type, "review");
    assert.deepEqual(decision.change, change);
    assert.ok(decision.reasons.length > 0);
  });

test("asks for a review when an open server starts asking for a sign-in", async () => {
  const decision = await decide({ ...notion, signIn: false }, record(remote(notion.url)), browser);

  assert.equal(decision.type, "review");
  assert.deepEqual(decision.change, { url: notion.url, signIn: true });
});

test("reports a missing, retired or unusable server without changing anything", async () => {
  assert.equal((await decide(notion, null)).type, "attention");
  assert.equal((await decide(notion, { ...record(), status: "deprecated" })).type, "attention");
  assert.equal(
    (await decide(notion, record(remote("https://{tenant}.notion.example/mcp")))).type,
    "attention",
  );
});

test("the listed connectors are valid, and a bad entry is refused", () => {
  const source = readSource();

  assert.deepEqual(problemsOf(source), []);
  assert.notDeepEqual(
    problemsOf(applyChange(source, "notion", { url: "http://mcp.notion.com/mcp" })),
    [],
  );
  assert.equal(
    applyChange(source, "notion", null).connectors.length,
    source.connectors.length - 1,
  );
});
