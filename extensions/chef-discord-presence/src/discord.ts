import { randomUUID } from "node:crypto";
import { connect } from "node:net";

import type { Activity } from "./activity.ts";

const opcodes = { handshake: 0, frame: 1, close: 2, ping: 3, pong: 4 };

const handshakeLimit = 5_000;

export interface Discord {
  show(activity: Activity | null): void;
  /** Clears the activity, then disconnects. */
  close(): Promise<void>;
}

export interface DiscordOptions {
  readonly applicationId: string;
  readonly paths: ReadonlyArray<string>;
  readonly signal: AbortSignal;
  readonly onClose: () => void;
}

/** Where Discord listens: https://docs.discord.com/developers/topics/rpc */
export function discordPaths(platform = process.platform, env = process.env) {
  const folder =
    platform === "win32"
      ? "\\\\?\\pipe"
      : env.XDG_RUNTIME_DIR || env.TMPDIR || env.TMP || env.TEMP || "/tmp";
  const separator = platform === "win32" ? "\\" : "/";

  return Array.from({ length: 10 }, (_, index) => `${folder}${separator}discord-ipc-${index}`);
}

const encode = (opcode: number, body: string) => {
  const header = Buffer.alloc(8);

  header.writeUInt32LE(opcode, 0);
  header.writeUInt32LE(Buffer.byteLength(body), 4);

  return Buffer.concat([header, Buffer.from(body)]);
};

const activityFrame = (activity: Activity | null) =>
  encode(
    opcodes.frame,
    JSON.stringify({
      cmd: "SET_ACTIVITY",
      args: { pid: process.pid, activity },
      nonce: randomUUID(),
    }),
  );

const isReady = (body: string) => {
  try {
    return JSON.parse(body)?.evt === "READY";
  } catch {
    return false;
  }
};

const open = (path: string, { applicationId, signal, onClose }: DiscordOptions) =>
  new Promise<Discord | null>((resolve) => {
    const socket = connect(path);
    const giveUp = () => socket.destroy();
    const timer = setTimeout(giveUp, handshakeLimit);
    const settle = (discord: Discord | null) => {
      clearTimeout(timer);
      signal.removeEventListener("abort", giveUp);
      resolve(discord);
    };
    let ready = false;
    let received = Buffer.alloc(0);

    signal.addEventListener("abort", giveUp);
    if (signal.aborted) giveUp();

    socket.on("connect", () =>
      socket.write(
        encode(opcodes.handshake, JSON.stringify({ v: 1, client_id: applicationId })),
      ),
    );
    // "close" always follows, and handles it.
    socket.on("error", () => undefined);
    socket.on("close", () => (ready ? onClose() : settle(null)));
    socket.on("data", (chunk) => {
      received = Buffer.concat([received, chunk]);

      while (received.length >= 8) {
        const opcode = received.readUInt32LE(0);
        const end = 8 + received.readUInt32LE(4);

        if (received.length < end) return;

        const body = received.toString("utf8", 8, end);

        received = received.subarray(end);

        if (opcode === opcodes.close) socket.destroy();
        else if (opcode === opcodes.ping) socket.write(encode(opcodes.pong, body));
        else if (!ready && opcode === opcodes.frame && isReady(body)) {
          ready = true;
          settle({
            show: (activity) => void socket.write(activityFrame(activity)),
            close: () => new Promise((done) => socket.end(activityFrame(null), () => done())),
          });
        }
      }
    });
  });

/** Connects to the Discord app, or gives null when it isn't open on this computer. */
export async function connectToDiscord(options: DiscordOptions): Promise<Discord | null> {
  for (const path of options.paths) {
    if (options.signal.aborted) return null;

    const discord = await open(path, options);

    if (discord) return discord;
  }

  return null;
}
