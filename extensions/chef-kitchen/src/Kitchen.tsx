import type { ChefApp } from "@usechef/plugin-sdk/app";
import { Button } from "@usechef/ui/components/button";
import { useMemo, useState } from "react";

import { type Order, ordersOf } from "./activity.ts";
import { Floor } from "./Floor.tsx";
import { useWork } from "./watch.ts";

const helpersText = (count: number) => (count === 1 ? "1 helper" : `${count} helpers`);

const nameOf = ({ mission, agent, text, helpers }: Order) =>
  [mission, agent, text, ...(helpers.length > 0 ? [helpersText(helpers.length)] : [])].join(", ");

export const kitchenPage = (chef: ChefApp) =>
  function Kitchen() {
    const missions = chef.useMissions();
    const snapshots = chef.useSnapshots();
    const [visible, setVisible] = useState(false);
    const [pointed, setPointed] = useState<string | null>(null);
    const work = useWork(chef.request, missions, snapshots, visible);
    const orders = useMemo(
      () => ordersOf(missions, snapshots, work),
      [missions, snapshots, work],
    );
    const closed = orders.length === 0;

    return (
      <div className="kitchen">
        <h1 className="unseen">Kitchen</h1>
        <ul className="rail" aria-label="Orders">
          {orders.map((order) => (
            <li key={order.missionId}>
              <a
                href={chef.href({ type: "mission", missionId: order.missionId })}
                aria-label={nameOf(order)}
                className={`ticket is-${order.state} ${pointed === order.missionId ? "pointed" : ""}`}
                onMouseEnter={() => setPointed(order.missionId)}
                onMouseLeave={() => setPointed(null)}
                onFocus={() => setPointed(order.missionId)}
                onBlur={() => setPointed(null)}
              >
                <chef.AgentAvatar agentId={order.agentId} className="avatar" />
                <span className="lines">
                  <span className="mission">{order.mission}</span>
                  <span className="doing" title={order.text}>
                    {order.text}
                  </span>
                  <span className="agent">
                    {order.agent}
                    {order.helpers.length > 0 && ` + ${helpersText(order.helpers.length)}`}
                  </span>
                </span>
              </a>
            </li>
          ))}
        </ul>
        <Floor
          orders={orders}
          pointed={pointed}
          onPoint={setPointed}
          onOpen={(missionId) => chef.open({ type: "mission", missionId })}
          onVisible={setVisible}
        />
        {closed && (
          <div className="closed">
            <div className="sign">
              <h2>The kitchen is closed</h2>
              <p>Start a mission and your agent comes in to cook.</p>
              <Button onClick={() => chef.open({ type: "new-mission" })}>New mission</Button>
            </div>
          </div>
        )}
      </div>
    );
  };
