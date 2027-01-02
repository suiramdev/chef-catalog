import { type ChefApp, definePlugin } from "@usechef/plugin-sdk/app";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
} from "@usechef/ui/components/field";
import { Switch } from "@usechef/ui/components/switch";
import { useEffect, useState } from "react";

import type { PresenceApi, Settings } from "./settings.ts";

const presenceSettings = (chef: ChefApp<PresenceApi>) =>
  function PresenceSettings() {
    const [settings, setSettings] = useState<Settings>();
    const [saving, setSaving] = useState(false);
    const [problem, setProblem] = useState<string>();

    const failed = (cause: Error) => setProblem(cause.message);

    useEffect(() => {
      chef.call("settings").then(setSettings, failed);

      return chef.on("changed", setSettings);
    }, []);

    const showProject = (show: boolean) => {
      setSaving(true);
      setProblem(undefined);
      chef
        .call("showProject", show)
        .then(setSettings, failed)
        .finally(() => setSaving(false));
    };

    return (
      <div className="presence">
        {settings && (
          <>
            <p role="status">
              {settings.connected
                ? "Connected to Discord."
                : "Not connected. Open the Discord app on this computer, and Chef connects within a few seconds."}
            </p>
            <Field orientation="horizontal">
              <FieldContent>
                <FieldLabel htmlFor="show-project">Show project name</FieldLabel>
                <FieldDescription>
                  Adds the project’s name when all the working missions belong to it. Anyone who can
                  see your Discord profile will read it.
                </FieldDescription>
              </FieldContent>
              <Switch
                id="show-project"
                checked={settings.showProject}
                disabled={saving}
                onCheckedChange={showProject}
              />
            </Field>
          </>
        )}
        {problem ? <p role="alert">{problem}</p> : !settings && <p role="status">Loading…</p>}
      </div>
    );
  };

export default definePlugin<PresenceApi>((chef) => {
  chef.section("settings", {
    id: "presence",
    title: "Discord presence",
    component: presenceSettings(chef),
  });

  chef.styles(`
    .presence { display: grid; gap: 16px; font-size: 14px; }
    [role="status"] { color: var(--muted-foreground); }
    [role="alert"] { color: var(--destructive); }
  `);
});
