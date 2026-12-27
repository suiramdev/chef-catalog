import type { ChefApp } from "@chef/plugin-sdk/app";
import { Button } from "@chef/ui/components/button";
import { useSyncExternalStore } from "react";

import { useEndings } from "./endings.ts";
import { ClosedScene, StationScene } from "./Scene.tsx";
import { detailsOf, stateLabels, stationsOf, summaryOf } from "./stations.ts";

function onVisibilityChange(listener: () => void) {
  document.addEventListener("visibilitychange", listener);

  return () => document.removeEventListener("visibilitychange", listener);
}

const useWindowVisible = () =>
  useSyncExternalStore(onVisibilityChange, () => document.visibilityState === "visible");

export function kitchenPage({
  useMissions,
  useAgents,
  useSnapshots,
  request,
  open,
  AgentAvatar,
}: ChefApp) {
  return function Kitchen() {
    const missions = useMissions();
    const agents = useAgents();
    const details = detailsOf(useSnapshots());
    const { endings, settled } = useEndings(request, missions);
    const visible = useWindowVisible();
    const stations = stationsOf(missions, agents, details, endings);
    const size = stations.length <= 2 ? "large" : stations.length <= 6 ? "medium" : "small";
    const closed = stations.length === 0;

    if (closed && !settled)
      return (
        <p role="status" className="opening">
          Opening the kitchen…
        </p>
      );

    return (
      <section
        aria-label="Kitchen"
        className={`kitchen ${closed ? "large closed" : size} ${visible ? "" : "still"}`}
      >
        <header>
          <h1>Kitchen</h1>
          <p>{closed ? "Closed for the night" : summaryOf(stations)}</p>
        </header>
        {closed ? (
          <div className="line">
            <div className="station">
              <ClosedScene />
              <div className="invitation">
                <p>No agent is cooking. Start a mission to open the kitchen.</p>
                <Button type="button" onClick={() => open({ type: "new-mission" })}>
                  New mission
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <ul className="line" aria-label="Stations">
            {stations.map((station) => (
              <li key={station.missionId}>
                <button
                  type="button"
                  className="station"
                  title={station.mission}
                  onClick={() => open({ type: "mission", missionId: station.missionId })}
                >
                  <StationScene station={station} Avatar={AgentAvatar} />
                  <span className="ticket">
                    <span className="mission">{station.mission}</span>
                    <span className="agent">{station.agent}</span>
                    <span className={`state is-${station.state}`}>{stateLabels[station.state]}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="floor" />
      </section>
    );
  };
}
