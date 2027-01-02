import { useEffect, useRef, useState } from "react";

import type { Order } from "./activity.ts";
import { Brigade, type Cook, dishesOf, figuresOf } from "./cooks.ts";
import { Painter } from "./draw.ts";
import { type Room, roomOf, smallest, tile } from "./room.ts";

const stillness = matchMedia("(prefers-reduced-motion: reduce)");

const smallestScale = 1.6;

interface View {
  readonly room: Room;
  /** The size of a drawn pixel, in CSS pixels. A whole number of the screen's own. */
  readonly scale: number;
  readonly offset: number;
  readonly width: number;
  readonly height: number;
  /** The page is too small for the whole kitchen, so it scrolls. */
  readonly tight: boolean;
}

export function viewOf(width: number, height: number, density: number): View {
  const [across, down] = [width * density, height * density];
  const pixel = Math.max(
    Math.ceil(density * smallestScale),
    Math.floor(Math.min(across / (smallest.columns * tile), down / (smallest.rows * tile))),
  );
  const columns = Math.max(smallest.columns, Math.floor(across / pixel / tile));
  const rows = Math.max(smallest.rows, Math.floor(down / pixel / tile));
  const drawn = Math.max(columns * tile, Math.ceil(across / pixel));

  return {
    room: roomOf(columns, rows),
    scale: pixel / density,
    offset: Math.floor((drawn - columns * tile) / 2),
    width: drawn,
    height: Math.max(rows * tile, Math.ceil(down / pixel)),
    tight: columns * tile * pixel > across || rows * tile * pixel > down,
  };
}

interface Stage {
  view: View;
  brigade: Brigade;
  painter: Painter;
  startedAt: number;
}

export function Floor({
  orders,
  pointed,
  onPoint,
  onOpen,
  onVisible,
}: {
  orders: ReadonlyArray<Order>;
  pointed: string | null;
  onPoint(missionId: string | null): void;
  onOpen(missionId: string): void;
  onVisible(visible: boolean): void;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<Stage>(null);
  const tags = useRef(new Map<string, HTMLElement>());
  const latest = useRef(orders);
  const [view, setView] = useState<View>();
  const [cooks, setCooks] = useState<ReadonlyArray<Cook>>([]);
  const [shown, setShown] = useState(false);
  const [still, setStill] = useState(stillness.matches);
  const [night, setNight] = useState(false);

  latest.current = orders;

  useEffect(() => {
    const box = frame.current!;
    const root = document.documentElement;
    let onScreen = false;

    const measure = () => {
      if (box.clientWidth > 0 && box.clientHeight > 0)
        setView(viewOf(box.clientWidth, box.clientHeight, devicePixelRatio));
    };
    const look = () => {
      const visible = onScreen && document.visibilityState === "visible";

      setShown(visible);
      onVisible(visible);
    };
    const readTheme = () => setNight(root.classList.contains("dark"));
    const readStillness = () => setStill(stillness.matches);

    const sizes = new ResizeObserver(measure);
    const seen = new IntersectionObserver((entries) => {
      onScreen = entries.at(-1)?.isIntersecting ?? false;
      look();
    });
    const theme = new MutationObserver(readTheme);

    sizes.observe(box);
    seen.observe(box);
    theme.observe(root, { attributes: true, attributeFilter: ["class"] });
    document.addEventListener("visibilitychange", look);
    stillness.addEventListener("change", readStillness);
    measure();
    readTheme();

    return () => {
      sizes.disconnect();
      seen.disconnect();
      theme.disconnect();
      document.removeEventListener("visibilitychange", look);
      stillness.removeEventListener("change", readStillness);
    };
  }, [onVisible]);

  useEffect(() => {
    if (!view || !shown) return;
    const known = stage.current;

    if (!known)
      stage.current = {
        view,
        brigade: new Brigade(view.room),
        painter: new Painter(canvas.current!),
        startedAt: performance.now(),
      };
    else {
      const { columns, rows } = known.view.room;

      if (columns !== view.room.columns || rows !== view.room.rows) known.brigade.resize(view.room);
      known.view = view;
    }

    const { brigade, painter, startedAt } = stage.current!;
    let previous = performance.now();
    let request = 0;
    let names = "";

    const draw = (at: number) => {
      const time = still ? 0 : (at - startedAt) / 1000;

      brigade.update(figuresOf(latest.current), time, still);
      if (!still) brigade.step(Math.min(0.1, (at - previous) / 1000), time);
      previous = at;

      const present = [...brigade.cooks.values()];
      const now = present.map(({ key }) => key).join("\n");

      if (now !== names) {
        names = now;
        setCooks(present);
      }

      painter.paint(
        {
          room: view.room,
          offset: view.offset,
          night,
          closed: latest.current.length === 0 && present.length === 0,
          cooks: present,
          dishes: dishesOf(latest.current, view.room),
        },
        time,
      );

      for (const cook of present) {
        const tag = tags.current.get(cook.key);

        if (!tag) continue;
        tag.style.transform = `translate(${(cook.x + view.offset) * view.scale}px, ${cook.y * view.scale}px)`;
        tag.classList.toggle("walking", cook.path.length > 0);
      }

      if (!still) request = requestAnimationFrame(draw);
    };

    draw(performance.now());

    return () => cancelAnimationFrame(request);
  }, [view, shown, still, night, still ? orders : null, still ? cooks : null]);

  const byMission = new Map(orders.map((order) => [order.missionId, order]));
  const point = (missionId: string) => ({
    onMouseEnter: () => onPoint(missionId),
    onMouseLeave: () => onPoint(null),
    onClick: () => onOpen(missionId),
  });

  return (
    <div ref={frame} className={`floor ${view?.tight ? "tight" : ""}`} aria-hidden="true">
      <canvas
        ref={canvas}
        width={view?.width ?? 1}
        height={view?.height ?? 1}
        style={view && { width: view.width * view.scale, height: view.height * view.scale }}
      />
      {view &&
        cooks.map(({ key, figure }) => {
          const order = byMission.get(figure.missionId);
          const doing = figure.helper
            ? order?.helpers.find(({ runId }) => key.endsWith(runId))
            : order;

          return (
            <div
              key={key}
              ref={(element) => {
                if (element) tags.current.set(key, element);
                else tags.current.delete(key);
              }}
              className={`cook ${figure.helper ? "helper" : ""} ${pointed === figure.missionId ? "pointed" : ""} ${order ? `is-${order.state}` : ""}`}
              style={{ "--px": `${view.scale}px` } as React.CSSProperties}
              {...point(figure.missionId)}
            >
              {doing && <span className="bubble">{doing.short}</span>}
            </div>
          );
        })}
      {view &&
        dishesOf(orders, view.room).map(({ missionId, x, y, state }) => (
          <div
            key={missionId}
            className={`dish is-${state} ${pointed === missionId ? "pointed" : ""}`}
            style={
              {
                "--px": `${view.scale}px`,
                transform: `translate(${(x + view.offset) * view.scale}px, ${y * view.scale}px)`,
              } as React.CSSProperties
            }
            {...point(missionId)}
          >
            <span className="bubble">{byMission.get(missionId)?.mission}</span>
          </div>
        ))}
    </div>
  );
}
