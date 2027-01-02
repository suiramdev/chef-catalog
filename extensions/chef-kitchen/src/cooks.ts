import type { Order, OrderState, Place } from "./activity.ts";
import { pathBetween, type Point, type Room, type Spot } from "./room.ts";

export interface Figure {
  readonly key: string;
  readonly missionId: string;
  readonly avatar: string;
  readonly helper: boolean;
  readonly place: Place;
  readonly short: string;
  readonly state: OrderState;
}

export interface Cook extends Point {
  readonly key: string;
  figure: Figure;
  x: number;
  y: number;
  place: Place;
  slot: number;
  spot: Spot;
  path: Point[];
  face: "up" | "down" | "left" | "right";
  settledAt: number;
  leaving: boolean;
}

export interface Dish extends Point {
  readonly missionId: string;
  readonly avatar: string;
  readonly state: "ready" | "burnt";
}

const speed = 72;
const helperSpeed = 88;

/** A cook finishes the gesture before running to the next station. */
const shortestStay = 1.4;

export function figuresOf(orders: ReadonlyArray<Order>): ReadonlyArray<Figure> {
  return orders
    .filter(({ state }) => state === "waiting" || state === "working")
    .flatMap(({ missionId, avatar, place, short, state, helpers }) => [
      { key: missionId, missionId, avatar, helper: false, place, short, state },
      ...helpers.map((helper) => ({
        key: `${missionId} ${helper.runId}`,
        missionId,
        avatar,
        helper: true,
        place: helper.place,
        short: helper.short,
        state: "working" as const,
      })),
    ]);
}

export function dishesOf(orders: ReadonlyArray<Order>, room: Room): ReadonlyArray<Dish> {
  return orders
    .flatMap(({ state, missionId, avatar }) =>
      state === "ready" || state === "burnt" ? [{ state, missionId, avatar }] : [],
    )
    .slice(0, room.dishes.length)
    .map((dish, index) => ({ ...dish, ...room.dishes[index]! }));
}

export class Brigade {
  readonly cooks = new Map<string, Cook>();
  private room: Room;
  private started = false;

  constructor(room: Room) {
    this.room = room;
  }

  /** Someone at each station takes the free place nearest to its start; extra cooks squeeze in. */
  private spotAt(place: Place, key: string): { slot: number; spot: Spot } {
    const spots = this.room.spots[place];
    const taken = [...this.cooks.values()]
      .filter((cook) => cook.key !== key && cook.place === place && !cook.leaving)
      .map(({ slot }) => slot);
    let slot = 0;

    while (taken.includes(slot)) slot++;
    const spot = spots[slot % spots.length]!;
    const crowd = Math.floor(slot / spots.length);

    return { slot, spot: { ...spot, x: spot.x + (crowd % 2 === 0 ? 1 : -1) * Math.min(crowd, 3) * 6 } };
  }

  private send(cook: Cook, place: Place) {
    Object.assign(cook, { place, ...this.spotAt(place, cook.key) });
    cook.path = [...pathBetween(this.room, cook, cook.spot)];
  }

  private settle(cook: Cook) {
    Object.assign(cook, this.spotAt(cook.figure.place, cook.key), { place: cook.figure.place });
    Object.assign(cook, { x: cook.spot.x, y: cook.spot.y, face: cook.spot.face, path: [] });
  }

  resize(room: Room) {
    this.room = room;

    for (const cook of this.cooks.values()) {
      if (cook.leaving) this.cooks.delete(cook.key);
      cook.slot = -1;
    }

    for (const cook of this.cooks.values()) this.settle(cook);
  }

  update(figures: ReadonlyArray<Figure>, now: number, still: boolean) {
    const present = new Set(figures.map(({ key }) => key));

    for (const figure of figures) {
      const known = this.cooks.get(figure.key);

      if (known) {
        known.figure = figure;

        if (known.leaving) {
          known.leaving = false;
          this.send(known, figure.place);
        } else if (still && known.place !== figure.place) this.settle(known);
        continue;
      }

      const { entrance } = this.room;
      const cook: Cook = {
        key: figure.key,
        figure,
        x: entrance.x,
        y: entrance.y,
        place: figure.place,
        slot: -1,
        spot: entrance,
        path: [],
        face: "down",
        settledAt: now,
        leaving: false,
      };

      if (still || !this.started) this.settle(cook);
      else this.send(cook, figure.place);
      this.cooks.set(cook.key, cook);
    }

    for (const cook of this.cooks.values())
      if (!present.has(cook.key) && !cook.leaving) {
        if (still) this.cooks.delete(cook.key);
        else {
          cook.leaving = true;
          cook.path = [...pathBetween(this.room, cook, this.room.entrance)];
        }
      }

    this.started = true;
  }

  step(seconds: number, now: number) {
    for (const cook of this.cooks.values()) {
      const target = cook.path[0];

      if (!target) {
        if (cook.leaving) this.cooks.delete(cook.key);
        else if (cook.place !== cook.figure.place && now - cook.settledAt > shortestStay)
          this.send(cook, cook.figure.place);
        continue;
      }

      const [dx, dy] = [target.x - cook.x, target.y - cook.y];
      const distance = Math.hypot(dx, dy);
      const reach = (cook.figure.helper ? helperSpeed : speed) * seconds;

      if (distance > 0.5)
        cook.face =
          Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up";

      if (distance > reach) {
        cook.x += (dx / distance) * reach;
        cook.y += (dy / distance) * reach;
        continue;
      }

      cook.x = target.x;
      cook.y = target.y;
      cook.path.shift();

      if (cook.path.length === 0 && !cook.leaving) {
        cook.face = cook.spot.face;
        cook.settledAt = now;
      }
    }
  }
}
