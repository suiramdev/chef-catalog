import assert from "node:assert/strict";
import { test } from "node:test";

import {
  detailsOf,
  endingOf,
  stationsOf,
  summaryOf,
  unopened,
} from "../extensions/chef-kitchen/src/stations.ts";

const mission = (id, changes = {}) => ({
  id,
  serverId: "local",
  name: `Mission ${id}`,
  agentId: null,
  status: "idle",
  unread: false,
  archived: false,
  lastActivityAt: "2026-01-02",
  ...changes,
});

const ada = { id: "ada", name: "Ada", archived: false };

const none = detailsOf([]);

test("each active mission has one station, even with one agent on several or several runs", () => {
  const stations = stationsOf(
    [
      mission("4", { serverId: "attic", status: "working" }),
      mission("2", { agentId: "ada", status: "working" }),
      mission("1", { agentId: "ada", status: "waiting" }),
      mission("3"),
      mission("5", { status: "working" }),
    ],
    [ada],
    detailsOf([
      {
        missions: ["1", "2", "3", "5"].map((id) => ({ id, number: Number(id) })),
        activity: [
          { missionId: "2", status: "preparing" },
          { missionId: "5", status: "preparing" },
          { missionId: "5", status: "running" },
        ],
      },
    ]),
    new Map(),
  );

  assert.deepEqual(
    stations.map(({ missionId, agent, state }) => [missionId, agent, state]),
    [
      ["1", "Ada", "awaiting-approval"],
      ["2", "Ada", "preparing"],
      ["5", "Pi", "running"],
      ["4", "Pi", "running"],
    ],
  );
  assert.equal(summaryOf(stations), "1 waiting for you · 2 cooking · 1 preparing");
});

test("plates and burning pans stay until the mission is opened", () => {
  const missions = [
    mission("1", { unread: true }),
    mission("2", { unread: true }),
    mission("3"),
    mission("4", { unread: true, archived: true }),
  ];
  const endings = new Map([
    ["1", "completed"],
    ["2", "failed"],
    ["3", "completed"],
    ["4", "completed"],
  ]);

  assert.deepEqual(
    unopened(missions).map(({ id }) => id),
    ["1", "2"],
  );
  assert.deepEqual(
    stationsOf(missions, [ada], none, endings).map(({ missionId, state }) => [missionId, state]),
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
