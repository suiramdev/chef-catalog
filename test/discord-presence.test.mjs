import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";

import { activityOf, startsOf } from "../extensions/chef-discord-presence/src/activity.ts";
import { discordPaths } from "../extensions/chef-discord-presence/src/discord.ts";
import { createPresence } from "../extensions/chef-discord-presence/src/presence.ts";

const mission = (id, status, projectId = "menu") => ({
  id,
  status,
  projectId,
  name: "Secret mission",
  archived: false,
});
const buttons = [{ label: "Chef on GitHub", url: "https://github.com/suiramdev/chef" }];
const projects = [
  { id: "menu", name: "Menu" },
  { id: "bar", name: "Bar" },
];

test("discord presence: the activity follows the missions", () => {
  const starts = new Map([
    ["1", 200],
    ["2", 100],
    ["3", 50],
  ]);
  const activity = (...missions) => activityOf(missions, starts, []);

  assert.equal(activity(), null);
  assert.equal(activity(mission("1", "idle")), null);
  assert.equal(activity({ ...mission("1", "waiting"), archived: true }), null);
  assert.deepEqual(activity(mission("1", "waiting")), {
    details: "Waiting for the chef",
    buttons,
  });
  assert.deepEqual(activity(mission("1", "working"), mission("3", "waiting")), {
    details: "Cooking 1 mission",
    timestamps: { start: 200 },
    buttons,
  });
  assert.deepEqual(activity(mission("1", "working"), mission("2", "working")), {
    details: "Cooking 2 missions",
    timestamps: { start: 100 },
    buttons,
  });
});

test("discord presence: a project shows only when all the working missions share it", () => {
  const state = (...missions) => activityOf(missions, new Map(), projects)?.state;

  assert.equal(state(mission("1", "working"), mission("2", "working")), "Project: Menu");
  assert.equal(state(mission("1", "working"), mission("2", "waiting", "bar")), "Project: Menu");
  assert.equal(state(mission("1", "working"), mission("2", "working", "bar")), undefined);
  assert.equal(state(mission("1", "working"), mission("2", "working", null)), undefined);
  assert.equal(state(mission("1", "working", null)), undefined);
  assert.equal(state(mission("1", "waiting")), undefined);
});

test("discord presence: a mission keeps its start until it is idle", () => {
  const first = startsOf([mission("1", "working")], new Map(), 1);
  const second = startsOf([mission("1", "waiting"), mission("2", "working")], first, 2);

  assert.deepEqual([...second], [["1", 1], ["2", 2]]);
  assert.deepEqual([...startsOf([mission("1", "idle")], second, 3)], []);
});

test("discord presence: the socket is where Discord puts it", () => {
  assert.equal(discordPaths("win32", {})[0], "\\\\?\\pipe\\discord-ipc-0");
  assert.equal(discordPaths("darwin", { TMPDIR: "/var/t" })[9], "/var/t/discord-ipc-9");
  assert.equal(discordPaths("linux", { XDG_RUNTIME_DIR: "/run/1" })[0], "/run/1/discord-ipc-0");
  assert.equal(discordPaths("linux", {})[0], "/tmp/discord-ipc-0");
});

const newPath = () =>
  process.platform === "win32"
    ? `\\\\?\\pipe\\chef-test-${randomUUID()}`
    : path.join(tmpdir(), `chef-${randomUUID().slice(0, 8)}.sock`);

const frame = (opcode, body) => {
  const text = Buffer.from(JSON.stringify(body));
  const header = Buffer.alloc(8);

  header.writeUInt32LE(opcode, 0);
  header.writeUInt32LE(text.length, 4);

  return Buffer.concat([header, text]);
};

/** A Discord app that keeps what it receives. `next()` waits for the next frame. */
async function fakeDiscord(address, { refuses = false } = {}) {
  const frames = [];
  const waiting = [];
  const sockets = new Set();
  const server = createServer((socket) => {
    let received = Buffer.alloc(0);

    sockets.add(socket);
    socket.on("error", () => undefined);
    socket.on("close", () => sockets.delete(socket));
    socket.on("data", (chunk) => {
      received = Buffer.concat([received, chunk]);
      while (received.length >= 8 && received.length >= 8 + received.readUInt32LE(4)) {
        const end = 8 + received.readUInt32LE(4);
        const found = {
          opcode: received.readUInt32LE(0),
          body: JSON.parse(received.toString("utf8", 8, end)),
        };

        received = received.subarray(end);
        if (waiting.length > 0) waiting.shift()(found);
        else frames.push(found);

        if (found.opcode !== 0) continue;
        if (refuses) {
          socket.write(frame(2, { code: 4000, message: "Invalid Client ID" }));
          continue;
        }

        // In two pieces, as a socket may deliver it.
        const ready = frame(1, { cmd: "DISPATCH", evt: "READY", data: {} });

        socket.write(ready.subarray(0, 5));
        setImmediate(() => socket.write(ready.subarray(5)));
      }
    });
  });

  server.listen(address);
  await once(server, "listening");

  return {
    frames,
    next: () =>
      frames.length > 0
        ? Promise.resolve(frames.shift())
        : new Promise((resolve) => waiting.push(resolve)),
    send: (opcode, body) => sockets.forEach((socket) => socket.write(frame(opcode, body))),
    async quit() {
      const closed = once(server, "close");

      server.close();
      sockets.forEach((socket) => socket.destroy());
      await closed;
    },
  };
}

function presenceOn(address) {
  const world = { missions: [], projects: [] };
  const changes = [];
  const waiting = [];
  const presence = createPresence({
    applicationId: "42",
    paths: [newPath(), address],
    missions: async () => world.missions,
    projects: async () => world.projects,
    onConnection: (connected) => {
      changes.push(connected);
      waiting.splice(0).forEach((resolve) => resolve());
    },
  });

  return {
    world,
    changes,
    presence,
    update: () => presence.update(new AbortController().signal),
    changed: () => new Promise((resolve) => waiting.push(resolve)),
  };
}

test("discord presence: it sends only changes, and clears the activity when it stops", { timeout: 20_000 }, async () => {
  const address = newPath();
  const discord = await fakeDiscord(address);
  const { world, presence, update } = presenceOn(address);

  try {
    await update();
    assert.deepEqual(await discord.next(), { opcode: 0, body: { v: 1, client_id: "42" } });
    assert.equal(presence.connected(), true);

    world.missions = [mission("1", "working")];
    await update();
    await update();
    world.missions = [mission("1", "working"), mission("2", "working")];
    await update();

    const one = await discord.next();

    assert.equal(one.opcode, 1);
    assert.equal(one.body.cmd, "SET_ACTIVITY");
    assert.equal(one.body.args.pid, process.pid);
    assert.equal(one.body.args.activity.details, "Cooking 1 mission");
    assert.doesNotMatch(JSON.stringify(one.body), /Secret|Menu|menu/);
    assert.equal((await discord.next()).body.args.activity.details, "Cooking 2 missions");

    discord.send(3, { hello: 1 });
    assert.deepEqual(await discord.next(), { opcode: 4, body: { hello: 1 } });

    world.missions = [];
    await update();
    assert.equal((await discord.next()).body.args.activity, null);

    world.missions = [mission("1", "waiting")];
    await update();
    assert.equal((await discord.next()).body.args.activity.details, "Waiting for the chef");

    await presence.close();
    assert.equal((await discord.next()).body.args.activity, null);
  } finally {
    await discord.quit();
  }
});

test("discord presence: it connects when Discord opens, and again after it restarts", { timeout: 20_000 }, async () => {
  const address = newPath();
  const { world, changes, changed, presence, update } = presenceOn(address);

  world.missions = [mission("1", "working")];
  await update();
  assert.equal(presence.connected(), false);
  assert.deepEqual(changes, []);

  for (const restart of [false, true]) {
    const discord = await fakeDiscord(address);

    await update();
    assert.equal(presence.connected(), true, `restart: ${restart}`);
    assert.equal((await discord.next()).opcode, 0);
    assert.equal((await discord.next()).body.args.activity.details, "Cooking 1 mission");

    const gone = changed();

    await discord.quit();
    await gone;
    assert.equal(presence.connected(), false);
  }

  assert.deepEqual(changes, [true, false, true, false]);
  await presence.close();
});

test("discord presence: a refused application and a stop leave it disconnected", { timeout: 20_000 }, async () => {
  const address = newPath();
  const discord = await fakeDiscord(address, { refuses: true });
  const { presence, update } = presenceOn(address);

  try {
    await update();
    assert.equal(presence.connected(), false);
    await presence.update(AbortSignal.abort());
    assert.equal(presence.connected(), false);
  } finally {
    await discord.quit();
  }
});
