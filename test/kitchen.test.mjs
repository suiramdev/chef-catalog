import assert from "node:assert/strict";
import { test } from "node:test";

import {
  endingOf,
  stationsOf,
  summaryOf,
  unopened,
} from "../extensions/chef-kitchen/src/stations.ts";

const mission = (id, changes = {}) => ({
  id,
  number: Number(id),
  name: `Mission ${id}`,
  harnessId: "pi",
  ownerBotId: null,
  lastActivityAt: "2026-01-02",
  lastReadAt: "2026-01-02",
  archivedAt: null,
  ...changes,
});

const ada = { id: "ada", name: "Ada", archivedAt: null };

const snapshot = (changes) => ({ missions: [], threads: [], bots: [ada], activity: [], ...changes });

test("each active mission has one station, even with one agent on several or several runs", () => {
  const stations = stationsOf(
    [
      snapshot({
        missions: [mission("2", { ownerBotId: "ada" }), mission("1", { ownerBotId: "ada" }), mission("3")],
        activity: [
          { missionId: "1", status: "awaiting-approval" },
          { missionId: "1", status: "running" },
          { missionId: "2", status: "preparing" },
        ],
      }),
      snapshot({ missions: [mission("4")], activity: [{ missionId: "4", status: "running" }] }),
    ],
    new Map(),
  );

  assert.deepEqual(
    stations.map(({ missionId, agent, state }) => [missionId, agent, state]),
    [
      ["1", "Ada", "awaiting-approval"],
      ["2", "Ada", "preparing"],
      ["4", "Pi", "running"],
    ],
  );
  assert.equal(summaryOf(stations), "1 waiting for you · 1 cooking · 1 preparing");
});

test("plates and burning pans stay until the mission is opened", () => {
  const missions = [
    mission("1", { lastReadAt: null }),
    mission("2", { lastReadAt: "2026-01-01" }),
    mission("3"),
    mission("4", { lastReadAt: null, archivedAt: "2026-01-03" }),
    mission("5", { lastReadAt: null }),
  ];
  const threads = [
    { id: "5", missionId: "5", lastActivityAt: "2026-01-02", lastReadAt: "2026-01-02" },
  ];
  const kitchen = snapshot({ missions, threads });
  const endings = new Map([
    ["1", "completed"],
    ["2", "failed"],
    ["3", "completed"],
  ]);

  assert.deepEqual(
    unopened(kitchen).map(({ id }) => id),
    ["1", "2"],
  );
  assert.deepEqual(
    stationsOf([kitchen], endings).map(({ missionId, state }) => [missionId, state]),
    [
      ["1", "completed"],
      ["2", "failed"],
    ],
  );
});

test("a stopped run leaves nothing on the pass", () => {
  const ended = (status) => endingOf([{ type: "run-status", status }, { type: "message" }]);

  assert.equal(ended("completed"), "completed");
  assert.equal(ended("failed"), "failed");
  assert.equal(ended("cancelled"), null);
  assert.equal(endingOf([]), null);
});
