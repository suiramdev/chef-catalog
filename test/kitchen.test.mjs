import assert from "node:assert/strict";
import { test } from "node:test";

import {
  follow,
  helpersOf,
  ordersOf,
  ownWork,
} from "../extensions/chef-kitchen/src/activity.ts";
import { Brigade, dishesOf, figuresOf } from "../extensions/chef-kitchen/src/cooks.ts";
import { pathBetween, roomOf, tile } from "../extensions/chef-kitchen/src/room.ts";

const tool = (runId, toolName, operation = {}, status = "running") => ({
  type: "tool-activity",
  runId,
  callId: `${toolName}-${JSON.stringify(operation)}`,
  toolName,
  status,
  operation,
});

const mission = (id, changes) => ({
  id,
  name: `Mission ${id}`,
  agentId: null,
  status: "idle",
  preparing: false,
  lastRun: null,
  unread: false,
  archived: false,
  lastActivityAt: `2026-01-01T00:00:0${id}Z`,
  ...changes,
});

test("kitchen: a cook goes where their latest tool is", () => {
  const place = (...events) => ownWork(follow(new Map(), events)).place;

  assert.equal(place(), "board");
  assert.equal(place(tool("a", "read", { path: "src/soup.ts" })), "pantry");
  assert.equal(place(tool("a", "read"), tool("a", "Edit", { path: "soup.ts" })), "prep");
  assert.equal(place(tool("a", "edit"), tool("a", "bash", { command: "bun  test" })), "stove");
  assert.equal(place(tool("a", "bash"), tool("a", "read", {}, "completed")), "stove");
  assert.equal(ownWork(follow(new Map(), [tool("a", "bash", { command: "bun\n test" })])).short, "bun test");
  assert.equal(
    ownWork(follow(new Map(), [tool("a", "read", { path: "C:\\menu\\soup.ts" })])).text,
    "Reading soup.ts",
  );
});

test("kitchen: helpers have their own work, and leave when they finish", () => {
  const started = follow(new Map(), [
    tool("main", "subagent"),
    { type: "run-started", runId: "helper", parentRunId: "main" },
    tool("helper", "grep", { pattern: "salt" }),
  ]);

  assert.equal(ownWork(started).place, "board");
  assert.deepEqual(
    helpersOf(started).map(({ runId, text }) => [runId, text]),
    [["helper", "Searching for salt"]],
  );

  const ended = follow(started, [{ type: "run-status", runId: "helper", status: "completed" }]);

  assert.equal(helpersOf(ended).length, 0);
  assert.equal(helpersOf(started).length, 1);
});

test("kitchen: only missions with something to show are orders, the ones that wait first", () => {
  const orders = ordersOf(
    [
      mission("1", {}),
      mission("2", { unread: true, lastRun: { result: "completed" } }),
      mission("3", { unread: true, lastRun: { result: "stopped" } }),
      mission("4", { status: "working", preparing: true, lastRun: { result: "failed" } }),
      mission("5", { status: "waiting" }),
      mission("6", { unread: true, lastRun: { result: "failed" } }),
      mission("7", { status: "working", archived: true }),
      mission("8", { lastRun: { result: "completed" } }),
    ],
    [],
    new Map(),
  );

  assert.deepEqual(
    orders.map(({ missionId, state, place }) => [missionId, state, place]),
    [
      ["5", "waiting", "pass"],
      ["4", "working", "sink"],
      ["6", "burnt", "pass"],
      ["2", "ready", "pass"],
    ],
  );
});

test("kitchen: every station can be reached without crossing furniture, at any size", () => {
  for (let columns = 18; columns <= 44; columns++)
    for (let rows = 11; rows <= 26; rows++) {
      const room = roomOf(columns, rows);
      const at = `${columns} by ${rows}`;
      const inside = ({ x, y }) =>
        room.blocks.some(
          ({ column, row, width, height }) =>
            x > column * tile &&
            x < (column + width) * tile &&
            y >= row * tile &&
            y < (row + height) * tile,
        );

      for (const [left, block] of room.blocks.entries())
        for (const other of room.blocks.slice(left + 1))
          assert.ok(
            block.column + block.width <= other.column ||
              other.column + other.width <= block.column ||
              block.row + block.height <= other.row ||
              other.row + other.height <= block.row,
            `${block.kind} and ${other.kind} overlap, ${at}`,
          );

      for (const [place, spots] of Object.entries(room.spots)) {
        assert.ok(spots.length > 0, `${place}, ${at}`);

        for (const spot of spots) {
          const path = pathBetween(room, room.entrance, spot);
          const steps = [room.entrance, ...path];

          assert.deepEqual(path.at(-1), { x: spot.x, y: spot.y });
          assert.ok(!path.some(inside), `${place} crosses furniture, ${at}`);
          for (const [index, step] of path.entries())
            assert.ok(
              Math.hypot(step.x - steps[index].x, step.y - steps[index].y) <= tile * 2,
              `${place} jumps, ${at}`,
            );
        }
      }
    }
});

test("kitchen: cooks walk in, change station and leave", () => {
  const room = roomOf(18, 11);
  const brigade = new Brigade(room);
  const cooking = (place) => [
    { key: "1", missionId: "1", avatar: "fox", helper: false, place, short: "", state: "working" },
  ];
  let now = 0;
  const run = (figures, seconds) => {
    for (const end = now + seconds; now < end; now += 0.05) {
      brigade.update(figures, now, false);
      brigade.step(0.05, now);
    }

    return brigade.cooks.get("1");
  };

  brigade.update([], 0, false);
  assert.ok(run(cooking("stove"), 0.2).path.length > 0);

  const { x, y } = run(cooking("stove"), 15);

  assert.deepEqual({ x, y }, { x: room.spots.stove[0].x, y: room.spots.stove[0].y });
  assert.equal(run(cooking("prep"), 15).y, room.spots.prep[0].y);
  assert.equal(run([], 15), undefined);

  brigade.update(cooking("pantry"), now, true);
  assert.equal(brigade.cooks.get("1").x, room.spots.pantry[0].x);
});

test("kitchen: more cooks than places squeeze in, and dishes stay on the pass", () => {
  const room = roomOf(18, 11);
  const brigade = new Brigade(room);
  const orders = ordersOf(
    Array.from({ length: 9 }, (_, index) => mission(String(index), { status: "waiting" })).concat(
      Array.from({ length: 9 }, (_, index) =>
        mission(`d${index}`, { unread: true, lastRun: { result: "completed" } }),
      ),
    ),
    [],
    new Map(),
  );

  brigade.update(figuresOf(orders), 0, true);
  assert.equal(new Set([...brigade.cooks.values()].map(({ x }) => x)).size, 9);
  assert.equal(dishesOf(orders, room).length, room.dishes.length);
});
