import { createProvider, type Api, type ApiKeyAuth } from "@earendil-works/pi-ai";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

import { recordType } from "./history";
import { bridgeModels } from "./models";
import { closeSession, openSession, streamClaude } from "./provider";

export const providerId = "claude-bridge";

// Pi asks for an API key when a provider has `login`. The claude command signs in by itself, so there is none.
const claudeCodeAccount: ApiKeyAuth = {
  name: "Claude Code account",
  check: async () => ({ type: "api_key", source: "the claude command" }),
  resolve: async () => ({ auth: { apiKey: providerId }, source: "the claude command" }),
};

export default function claudeBridge(pi: ExtensionAPI): void {
  pi.registerProvider(
    createProvider<Api>({
      id: providerId,
      name: "Claude Code",
      baseUrl: providerId,
      auth: { apiKey: claudeCodeAccount },
      models: bridgeModels().map((model) => ({
        ...model,
        api: providerId,
        provider: providerId,
        baseUrl: providerId,
      })),
      api: { stream: streamClaude, streamSimple: streamClaude },
    }),
  );

  pi.on("session_start", (_event, context) =>
    openSession(context.sessionManager.getSessionId(), context.cwd, {
      read: () =>
        context.sessionManager
          .getBranch()
          .flatMap((entry) =>
            entry.type === "custom" && entry.customType === recordType ? [entry.data] : [],
          ),
      write: (record) => pi.appendEntry(recordType, record),
    }),
  );

  pi.on("session_shutdown", (_event, context) =>
    closeSession(context.sessionManager.getSessionId()),
  );
}
