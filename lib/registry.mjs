import { addressProblem } from "./catalog.mjs";

const official = "io.modelcontextprotocol.registry/official";

export async function readRegistry(name, base = "https://registry.modelcontextprotocol.io") {
  const response = await fetch(
    `${base}/v0/servers/${encodeURIComponent(name)}/versions/latest`,
    { signal: AbortSignal.timeout(20_000) },
  );

  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`The registry answered ${response.status} for ${name}.`);

  const { server, _meta } = await response.json();

  if (server?.name !== name) throw new Error(`The registry returned another server for ${name}.`);

  return {
    version: String(server.version),
    status: _meta?.[official]?.status ?? "unknown",
    remotes: Array.isArray(server.remotes) ? server.remotes : [],
  };
}

const initialize = JSON.stringify({
  jsonrpc: "2.0",
  id: 1,
  method: "initialize",
  params: {
    protocolVersion: "2025-06-18",
    capabilities: {},
    clientInfo: { name: "chef-catalog", version: "1.0.0" },
  },
});

export async function probe(url) {
  try {
    const response = await fetch(url, {
      method: "POST",
      redirect: "manual",
      signal: AbortSignal.timeout(20_000),
      headers: {
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
      },
      body: initialize,
    });

    await response.body?.cancel();

    if (response.ok) return "none";

    return response.status === 401 &&
      /\bresource_metadata=/i.test(response.headers.get("www-authenticate") ?? "")
      ? "browser"
      : "failed";
  } catch {
    return "failed";
  }
}

const normal = (url) => url.replace(/\/$/, "");

const needsKey = (remote) =>
  (remote.headers ?? []).some((header) => header.isRequired && !header.value);

export async function decide(connector, record, check = probe) {
  if (record === null || record.status !== "active")
    return {
      type: "attention",
      title: `${connector.name} is ${record === null ? "missing from" : `${record.status} in`} the MCP Registry`,
      detail: `Chef still lists it at ${connector.url}. Check with the vendor, then update or remove \`${connector.slug}\` in connectors.json.`,
    };

  const remotes = record.remotes.filter(
    (remote) =>
      remote.type === "streamable-http" &&
      addressProblem(remote.url) === null &&
      new URL(remote.url).protocol === "https:",
  );

  const current = remotes.find((remote) => normal(remote.url) === normal(connector.url));
  const sameHost = remotes.filter(
    (remote) => new URL(remote.url).origin === new URL(connector.url).origin,
  );

  const target = current ?? sameHost[0] ?? remotes[0];

  if (!target)
    return {
      type: "attention",
      title: `${connector.name} lists no usable address in the MCP Registry`,
      detail: `Version ${record.version} of ${connector.registry} has no https streamable HTTP address.`,
    };

  if (needsKey(target))
    return {
      type: "review",
      change: null,
      reasons: [
        `Version ${record.version} asks for a key at ${target.url}. Chef connects only with a browser sign-in or none, so this removes the connector. Copies that people already connected keep working.`,
      ],
    };

  const signIn = await check(target.url);

  if (current)
    return signIn === "browser" && !connector.signIn
      ? {
          type: "review",
          change: { url: connector.url, signIn: true },
          reasons: ["The server now asks people to sign in with their browser."],
        }
      : { type: "none" };

  const reasons = [];
  const change = {
    url: target.url,
    signIn: signIn === "failed" ? connector.signIn : signIn === "browser",
  };

  if (sameHost.length === 0)
    reasons.push(`The host changes from ${new URL(connector.url).host} to ${new URL(target.url).host}.`);
  else if (sameHost.length > 1)
    reasons.push(
      `The registry lists several addresses on this host, so the job can't tell which one replaces ${connector.url}: ${sameHost.map(({ url }) => url).join(", ")}.`,
    );

  if (signIn === "failed") reasons.push(`${target.url} didn't answer like a working MCP server.`);
  else if (change.signIn !== connector.signIn)
    reasons.push(
      change.signIn ? "It asks for a browser sign-in." : "It no longer asks for a sign-in.",
    );

  return reasons.length === 0 ? { type: "publish", change } : { type: "review", change, reasons };
}

export function applyChange(source, slug, change) {
  return {
    ...source,
    connectors: source.connectors.flatMap((connector) =>
      connector.slug !== slug ? [connector] : change === null ? [] : [{ ...connector, ...change }],
    ),
  };
}
