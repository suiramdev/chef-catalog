import type { ChefApp, Mission } from "@usechef/plugin-sdk/app";
import { Button } from "@usechef/ui/components/button";
import { Input } from "@usechef/ui/components/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@usechef/ui/components/select";
import { type FormEvent, useState } from "react";

import { boardOf, columns, timeAgo } from "./columns.ts";

const shownAtFirst = 20;

const everyProject = { value: "all", label: "All projects" };

type Message = { readonly text: string; readonly failed?: boolean; readonly undo?: () => void };

export const boardPage = (chef: ChefApp) =>
  function Board() {
    const missions = chef.useMissions();
    const projects = chef.useProjects();
    const agents = chef.useAgents();
    const servers = chef.useServers();
    const [chosen, setChosen] = useState("all");
    const [message, setMessage] = useState<Message>();
    const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());

    const project = projects.find(({ id, archived }) => id === chosen && !archived);
    const board = boardOf(missions, project?.id ?? "all");

    const options = [
      everyProject,
      ...projects
        .filter(({ archived }) => !archived)
        .map(({ id, name, serverId }) => {
          const server = servers.find((item) => item.id === serverId);

          return { value: id, label: serverId === "local" ? name : `${name} (${server?.name})` };
        }),
    ];

    const attempt = (work: Promise<unknown>, done?: Message) =>
      work.then(
        () => setMessage(done),
        (cause: Error) => setMessage({ text: cause.message, failed: true }),
      );

    const archive = ({ id, name }: Mission) =>
      void attempt(chef.archiveMission(id), {
        text: `Archived ${name}.`,
        undo: () => void attempt(chef.unarchiveMission(id)),
      });

    const card = (mission: Mission) => {
      const owner = projects.find(({ id }) => id === mission.projectId);
      const agent = agents.find(({ id }) => id === mission.agentId);

      return (
        <li key={mission.id} className="card">
          <a href={chef.href({ type: "mission", missionId: mission.id })}>{mission.name}</a>
          <p>
            <chef.AgentAvatar agentId={agent?.id ?? null} className="avatar" />
            <span className="about">
              {agent?.name ?? "Chef"}
              {owner && ` · ${owner.name}`}
            </span>
            <time dateTime={mission.lastActivityAt}>
              {timeAgo(mission.lastActivityAt, Date.now())}
            </time>
          </p>
          {mission.status === "idle" && (
            <Button
              variant="ghost"
              size="sm"
              className="archive"
              aria-label={`Archive ${mission.name}`}
              onClick={() => archive(mission)}
            >
              Archive
            </Button>
          )}
        </li>
      );
    };

    return (
      <div className="board">
        <header>
          <h1>Mission board</h1>
          <Select
            items={options}
            value={project?.id ?? "all"}
            onValueChange={(value) => setChosen(value ?? "all")}
          >
            <SelectTrigger aria-label="Project" className="project">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {options.map(({ value, label }) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <StartMission
            place={project ? `in ${project.name}` : "without a project"}
            start={(prompt) => chef.startMission({ prompt, projectId: project?.id })}
          />
        </header>
        <div className={message?.failed ? "message failed" : "message"} role="status">
          {message?.text}
          {message?.undo && (
            <Button variant="ghost" size="sm" onClick={message.undo}>
              Undo
            </Button>
          )}
        </div>
        <div className="columns">
          {columns.map(({ id, title, empty }) => {
            const found = board.get(id) ?? [];
            const shown = expanded.has(id) ? found : found.slice(0, shownAtFirst);

            return (
              <section key={id} aria-label={title}>
                <h2>
                  <span className={`dot is-${id}`} />
                  {title}
                  <span className="count">{found.length}</span>
                </h2>
                {found.length === 0 ? (
                  <p className="empty">{empty}</p>
                ) : (
                  <ul>{shown.map(card)}</ul>
                )}
                {shown.length < found.length && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setExpanded(new Set([...expanded, id]))}
                  >
                    Show all {found.length}
                  </Button>
                )}
              </section>
            );
          })}
        </div>
      </div>
    );
  };

function StartMission({
  place,
  start,
}: {
  place: string;
  start: (prompt: string) => Promise<unknown>;
}) {
  const [prompt, setPrompt] = useState("");
  const [starting, setStarting] = useState(false);
  const [problem, setProblem] = useState<string>();

  const submit = (event: FormEvent) => {
    event.preventDefault();

    if (starting || prompt.trim() === "") return;

    setStarting(true);
    setProblem(undefined);
    start(prompt.trim())
      .then(
        () => setPrompt(""),
        (cause: Error) => setProblem(cause.message),
      )
      .finally(() => setStarting(false));
  };

  return (
    <form onSubmit={submit}>
      <div className="prompt">
        <Input
          aria-label={`Start a mission ${place}`}
          placeholder={`Start a mission ${place}…`}
          value={prompt}
          disabled={starting}
          onChange={(event) => setPrompt(event.target.value)}
        />
      </div>
      <Button type="submit" disabled={starting || prompt.trim() === ""}>
        {starting ? "Starting…" : "Start"}
      </Button>
      {problem && (
        <p role="alert" className="problem">
          {problem}
        </p>
      )}
    </form>
  );
}
