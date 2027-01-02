import type { ChefApp, Mission, Snapshot } from "@usechef/plugin-sdk/app";
import { useEffect, useRef, useState } from "react";

import { follow, type Runs } from "./activity.ts";

const everyMs = 1000;

// ponytail: a helper that started before the last 1,000 events shows as its mission's cook, until it stops.
const tail = 1000;

interface Followed {
  readonly threadId: string;
  readonly cursor: number;
  readonly runs: Runs;
}

const statusRank = { preparing: 0, running: 1, "awaiting-approval": 2 } as const;

export function threadOf(missionId: string, snapshots: ReadonlyArray<Snapshot>): string {
  const active = snapshots
    .flatMap(({ activity }) => activity)
    .filter((item) => item.missionId === missionId)
    .toSorted((left, right) => statusRank[right.status] - statusRank[left.status]);

  return active[0]?.threadId ?? missionId;
}

async function catchUp(
  request: ChefApp["request"],
  missionId: string,
  threadId: string,
  known: Followed | undefined,
): Promise<Followed> {
  const read = async (after: number) => {
    const reply = await request({ type: "thread", missionId, threadId, after });

    if (reply.type !== "thread-state") throw new Error("Chef sent something else");

    return reply;
  };

  let { cursor, runs } = known?.threadId === threadId ? known : { cursor: 0, runs: new Map() };
  let page = await read(cursor);

  if (page.watermark - cursor > tail) {
    cursor = page.watermark - tail;
    runs = new Map();
    page = await read(cursor);
  }

  while (page.events.length > 0) {
    runs = follow(runs, page.events);
    cursor = page.cursor;

    if (cursor >= page.watermark) break;
    page = await read(cursor);
  }

  return { threadId, cursor, runs };
}

/** What the agents of the missions at work are doing, read while the kitchen is on screen. */
export function useWork(
  request: ChefApp["request"],
  missions: ReadonlyArray<Mission>,
  snapshots: ReadonlyArray<Snapshot>,
  visible: boolean,
): ReadonlyMap<string, Runs> {
  const [work, setWork] = useState<ReadonlyMap<string, Runs>>(new Map());
  const followed = useRef(new Map<string, Followed>());
  const active = missions
    .filter(({ status, archived }) => status !== "idle" && !archived)
    .map(({ id }) => `${id} ${threadOf(id, snapshots)}`)
    .toSorted()
    .join("\n");

  useEffect(() => {
    if (!visible) return;
    const wanted = active === "" ? [] : active.split("\n").map((line) => line.split(" "));
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;

    const look = async () => {
      const found = await Promise.all(
        wanted.map(async ([missionId = "", threadId = ""]) => {
          const known = followed.current.get(missionId);

          // A mission Chef can't read keeps its cook, and is asked again from the start.
          const now = await catchUp(request, missionId, threadId, known).catch(() => undefined);

          return [missionId, now, known] as const;
        }),
      );

      if (stopped) return;

      followed.current = new Map(found.flatMap(([id, now]) => (now ? [[id, now] as const] : [])));

      if (found.some(([, now, known]) => now?.runs !== known?.runs) || found.length === 0)
        setWork(new Map([...followed.current].map(([id, { runs }]) => [id, runs])));

      if (wanted.length > 0) timer = setTimeout(look, everyMs);
    };

    void look();

    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [active, request, visible]);

  return work;
}
