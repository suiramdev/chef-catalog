import { createHash } from "node:crypto";

import type { SessionStoreEntry } from "@anthropic-ai/claude-agent-sdk";
import type { AssistantMessage } from "@earendil-works/pi-ai";
import { z } from "zod";

import type { AnthropicMessage } from "./request";

export const recordType = "chef-claude-bridge";

const Entry = z.looseObject({ type: z.string(), uuid: z.string().optional() });

const Cut = z.object({ session: z.string(), entry: z.string() });

const HistoryRecord = z.object({
  session: z.string(),
  after: Cut.optional(),
  entries: z.array(Entry),
});

export type HistoryRecord = z.infer<typeof HistoryRecord>;

type Cut = z.infer<typeof Cut>;

export interface History {
  readonly read: () => ReadonlyArray<unknown>;
  readonly write: (record: HistoryRecord) => void;
}

const Reply = z.object({ type: z.literal("assistant"), message: z.object({ id: z.string() }) });

export interface Continued {
  readonly after: Cut;
  readonly entries: ReadonlyArray<SessionStoreEntry>;
  readonly messages: ReadonlyArray<AnthropicMessage>;
}

function digests(messages: ReadonlyArray<AnthropicMessage>): string[] {
  let digest = "";

  return messages.map((message) => {
    digest = createHash("sha256")
      .update(digest)
      .update(JSON.stringify(message))
      .digest("hex")
      .slice(0, 16);

    return digest;
  });
}

export const replyToken = (
  session: string,
  messageId: string,
  asked: ReadonlyArray<AnthropicMessage>,
): string => [session, messageId, digests(asked).at(-1) ?? ""].join("|");

const Child = z.object({ parentUuid: z.string().nullable().default(null) });

const PromptSnapshot = z.object({
  uuid: z.string(),
  parentUuid: z.string().nullable(),
  attachment: z.object({ type: z.literal("prompt_snapshot") }),
});

export const stored = (entries: ReadonlyArray<SessionStoreEntry>): SessionStoreEntry[] =>
  entries.flatMap((entry) => {
    if (entry.uuid === undefined) return [];

    const snapshot = PromptSnapshot.safeParse(entry).data;

    if (snapshot) return [{ type: entry.type, ...snapshot }];

    const { toolUseResult: _, ...kept } = entry;

    return [kept];
  });

function withoutSavedPrompts(entries: ReadonlyArray<SessionStoreEntry>): SessionStoreEntry[] {
  const parents = new Map<string, string | null>();
  const kept = (uuid: string | null): string | null =>
    uuid === null ? null : parents.has(uuid) ? (parents.get(uuid) ?? null) : uuid;

  return entries.flatMap((entry) => {
    const snapshot = PromptSnapshot.safeParse(entry).data;
    const parent = kept(Child.parse(entry).parentUuid);

    if (snapshot) {
      parents.set(snapshot.uuid, parent);

      return [];
    }

    return [{ ...entry, parentUuid: parent }];
  });
}

function entriesOf(
  records: ReadonlyMap<string, ReadonlyArray<HistoryRecord>>,
  session: string,
): SessionStoreEntry[] {
  const own = records.get(session) ?? [];
  const after = own.find((record) => record.after !== undefined)?.after;
  const earlier = after ? through(entriesOf(records, after.session), after.entry) : [];

  return [...earlier, ...own.flatMap(({ entries }) => entries)];
}

const through = (entries: SessionStoreEntry[], uuid: string): SessionStoreEntry[] =>
  entries.slice(0, entries.findIndex((entry) => entry.uuid === uuid) + 1);

function readRecords(history: History): Map<string, HistoryRecord[]> {
  const records = new Map<string, HistoryRecord[]>();

  for (const data of history.read()) {
    const record = HistoryRecord.safeParse(data).data;

    if (record) records.set(record.session, [...(records.get(record.session) ?? []), record]);
  }

  return records;
}

export function continued(
  history: History,
  model: string,
  replies: ReadonlyArray<AssistantMessage>,
  messages: ReadonlyArray<AnthropicMessage>,
): Continued | undefined {
  const lengths = new Map(digests(messages).map((digest, index) => [digest, index + 1]));
  const records = readRecords(history);

  for (const reply of replies.toReversed()) {
    if (reply.model !== model) continue;

    const [session, messageId, digest] = reply.responseId?.split("|") ?? [];
    const asked = digest === undefined ? undefined : lengths.get(digest);

    if (!session || asked === undefined || messages[asked]?.role !== "assistant") continue;

    const entries = entriesOf(records, session);
    const last = entries.findLast((entry) => Reply.safeParse(entry).data?.message.id === messageId);

    if (last?.uuid === undefined) continue;

    return {
      after: { session, entry: last.uuid },
      entries: withoutSavedPrompts(through(entries, last.uuid)),
      messages: messages.slice(asked + 1),
    };
  }

  return undefined;
}
