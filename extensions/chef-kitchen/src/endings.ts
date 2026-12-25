import type { ChefApp, Mission, Snapshot } from "@chef/plugin-sdk/app";
import { useEffect, useState } from "react";

import { type Ending, endingOf, unopened } from "./stations.ts";

const pageSize = 128;

async function readEnding(
  request: ChefApp["request"],
  mission: Mission,
): Promise<Ending | null> {
  const read = (after: number) =>
    request({ type: "thread", missionId: mission.id, threadId: mission.id, after });

  const first = await read(0);

  if (first.type !== "thread-state") return null;
  const last = first.watermark > pageSize ? await read(first.watermark - pageSize) : first;

  return last.type === "thread-state" ? endingOf(last.events) : null;
}

type Known = { readonly at: string; readonly ending: Ending | null };

/**
 * The snapshot says which missions stopped and weren't opened since, but not how
 * their last run ended. That is read once from each mission's conversation.
 */
export function useEndings(request: ChefApp["request"], snapshots: ReadonlyArray<Snapshot>) {
  const [known, setKnown] = useState<ReadonlyMap<string, Known>>(new Map());
  const missions = snapshots.flatMap(unopened);
  const wanted = missions.map(({ id, lastActivityAt }) => `${id} ${lastActivityAt}`).join("\n");

  useEffect(() => {
    let current = true;
    const listed = new Set(missions.map(({ id }) => id));

    setKnown((all) =>
      [...all.keys()].every((id) => listed.has(id))
        ? all
        : new Map([...all].filter(([id]) => listed.has(id))),
    );

    for (const mission of missions) {
      const at = mission.lastActivityAt;

      if (known.get(mission.id)?.at === at) continue;

      readEnding(request, mission)
        .then(
          (ending): Known => ({ at, ending }),
          // An unread ending keeps no date, so the next change or visit asks again.
          (): Known => ({ at: "", ending: null }),
        )
        .then((read) => {
          if (current) setKnown((all) => new Map([...all, [mission.id, read]]));
        });
    }

    return () => {
      current = false;
    };
  }, [wanted]);

  return {
    endings: new Map([...known].map(([id, { ending }]) => [id, ending])),
    settled: missions.every(({ id }) => known.has(id)),
  };
}
