import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { delimiter, dirname, join } from "node:path";

import { getAgentDir } from "@earendil-works/pi-coding-agent";
import { z } from "zod";

import { claudeExecutable, searchPath } from "./claude";
import { claudeQuery, claudeSdk } from "./sdk";

const listTimeoutMs = 30_000;
const freshForMs = 5 * 60_000;

const Cache = z.object({ checkedAt: z.number(), models: z.array(z.string().min(1)) });

const cachePath = (): string => join(getAgentDir(), "claude-bridge-models.json");

function cached(): z.infer<typeof Cache> {
  try {
    return Cache.parse(JSON.parse(readFileSync(cachePath(), "utf8")));
  } catch {
    return { checkedAt: 0, models: [] };
  }
}

export const listedModels = (): ReadonlyArray<string> => cached().models;

export const listingIsFresh = (): boolean => Date.now() - cached().checkedAt < freshForMs;

// Claude Code answers this while it starts, before any message, so it uses none of the plan.
export async function listModels(signal: AbortSignal): Promise<void> {
  const pathToClaudeCodeExecutable = claudeExecutable();
  const sdk = await claudeSdk();
  const controller = new AbortController();
  const stop = AbortSignal.any([signal, AbortSignal.timeout(listTimeoutMs)]);
  const aborted = Promise.withResolvers<never>();

  aborted.promise.catch(() => undefined);

  const abort = () => {
    controller.abort();
    aborted.reject(new Error("Claude Code didn't list its models in time."));
  };

  if (stop.aborted) abort();
  else stop.addEventListener("abort", abort, { once: true });

  const silent = async function* () {
    await aborted.promise.catch(() => undefined);
  };

  const query = claudeQuery(sdk, {
    prompt: silent(),
    options: {
      cwd: homedir(),
      pathToClaudeCodeExecutable,
      env: {
        ...process.env,
        PATH: searchPath().join(delimiter),
        ENABLE_CLAUDEAI_MCP_SERVERS: "0",
      },
      tools: [],
      strictMcpConfig: true,
      settingSources: [],
      persistSession: false,
      abortController: controller,
    },
  });

  try {
    const models = await Promise.race([query.supportedModels(), aborted.promise]);
    const ids = new Set(models.map((model) => model.resolvedModel ?? model.value));

    mkdirSync(dirname(cachePath()), { recursive: true, mode: 0o700 });
    writeFileSync(cachePath(), JSON.stringify({ checkedAt: Date.now(), models: [...ids] }), {
      mode: 0o600,
    });
  } finally {
    stop.removeEventListener("abort", abort);
    abort();
    query.close();
  }
}
