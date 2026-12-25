import type { ChefApp } from "@chef/plugin-sdk/app";
import type { CSSProperties, ReactNode } from "react";

import * as art from "./art.tsx";
import type { Sprite } from "./pixels.ts";
import type { Station, StationState } from "./stations.ts";

type Placed = { readonly "--x": number; readonly "--y": number; readonly "--w": number };

const place = (x: number, y: number, width: number): CSSProperties =>
  ({ "--x": x, "--y": y, "--w": width }) satisfies Placed as CSSProperties;

function Picture({
  of,
  x,
  y,
  motion = "",
  flipped = false,
}: {
  of: Sprite;
  x: number;
  y: number;
  motion?: string;
  flipped?: boolean;
}) {
  return (
    <span className={`placed ${motion}`} style={place(x, y, of.width)}>
      <img src={of.url} alt="" draggable={false} className={flipped ? "flipped" : undefined} />
    </span>
  );
}

const props: Record<StationState, { behind: ReactNode; arms: ReactNode; front: ReactNode }> = {
  preparing: {
    behind: <Picture of={art.shelf} x={2} y={13} />,
    arms: (
      <>
        <Picture of={art.armForward} x={43} y={33} />
        <Picture of={art.carrot} x={51} y={27} />
      </>
    ),
    front: (
      <>
        <Picture of={art.board} x={2} y={41} />
        <Picture of={art.tomato} x={4} y={35} motion="drop first" />
        <Picture of={art.leek} x={13} y={33} motion="drop second" />
        <Picture of={art.tomato} x={20} y={35} motion="drop third" />
      </>
    ),
  },
  running: {
    behind: <Picture of={art.rail} x={3} y={8} />,
    arms: <Picture of={art.armForward} x={18} y={32} flipped />,
    front: (
      <>
        <Picture of={art.stove} x={1} y={39} />
        <Picture of={art.flameA} x={5} y={35} motion="flicker" />
        <Picture of={art.flameB} x={5} y={35} motion="flicker late" />
        <Picture of={art.steam} x={5} y={12} motion="rise" />
        <Picture of={art.steam} x={14} y={12} motion="rise late" />
        <Picture of={art.food} x={3} y={28} motion="toss" />
        <Picture of={art.pan} x={2} y={30} motion="shake" />
      </>
    ),
  },
  "awaiting-approval": {
    behind: <Picture of={art.lamp} x={3} y={0} />,
    arms: <Picture of={art.armUp} x={44} y={23} motion="wave" />,
    front: (
      <>
        <Picture of={art.ringing} x={8} y={27} motion="blink" />
        <Picture of={art.bell} x={5} y={33} motion="ding" />
      </>
    ),
  },
  completed: {
    behind: <Picture of={art.lamp} x={3} y={0} />,
    arms: null,
    front: (
      <>
        <Picture of={art.plate} x={2} y={35} />
        <Picture of={art.sparkle} x={1} y={27} motion="twinkle" />
        <Picture of={art.sparkle} x={18} y={29} motion="twinkle late" />
      </>
    ),
  },
  failed: {
    behind: <Picture of={art.rail} x={3} y={8} />,
    arms: (
      <>
        <Picture of={art.armUp} x={44} y={23} motion="wave" />
        <Picture of={art.armUp} x={21} y={23} motion="wave" flipped />
      </>
    ),
    front: (
      <>
        <Picture of={art.stove} x={1} y={39} />
        <Picture of={art.smoke} x={5} y={8} motion="billow" />
        <Picture of={art.smoke} x={1} y={14} motion="billow late" />
        <Picture of={art.blazeA} x={3} y={24} motion="flicker" />
        <Picture of={art.blazeB} x={3} y={24} motion="flicker late" />
        <Picture of={art.pan} x={2} y={33} />
      </>
    ),
  },
};

export function StationScene({
  station: { agentId, state },
  Avatar,
}: {
  station: Station;
  Avatar: ChefApp["AgentAvatar"];
}) {
  const { behind, arms, front } = props[state];

  return (
    <span className="scene" aria-hidden="true">
      {behind}
      <span className={`cook is-${state}`}>
        <Picture of={art.body} x={26} y={29} />
        <span className="placed" style={place(22, 3, 28)}>
          <Avatar agentId={agentId} className="avatar" />
        </span>
        {arms}
      </span>
      <span className="counter" />
      {front}
    </span>
  );
}

export function ClosedScene() {
  return (
    <span className="scene closed-scene" aria-hidden="true">
      <Picture of={art.nightWindow} x={6} y={4} />
      <Picture of={art.closedSign} x={56} y={4} motion="sway" />
      <Picture of={art.rail} x={102} y={8} />
      <span className="counter" />
      <Picture of={art.pot} x={64} y={33} />
      <Picture of={art.pot} x={106} y={33} />
    </span>
  );
}
