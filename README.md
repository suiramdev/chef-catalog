# Chef catalog

Everything [Chef](https://github.com/suiramdev/chef) lists in its Marketplace: agents, skills, packs, plug-ins and connectors, with some [example plug-ins](#example-plug-ins). Chef reads it from GitHub Pages every few hours, so a change here reaches people without a Chef release:

| Published file | What it holds |
| --- | --- |
| [`v1/marketplace.json`](https://suiramdev.github.io/chef-catalog/v1/marketplace.json) | The date and SHA-256 of the current bundle, which holds every file in `marketplace/` |
| [`v1/catalog.json`](https://suiramdev.github.io/chef-catalog/v1/catalog.json) | The connectors |

A push to `main` publishes both. Before pushing, commit and run `npm test` and `npm run build`.

## Change an agent, a skill or a pack

`marketplace/catalog.json` lists the entries.

| Entry | Files in `marketplace/` |
| --- | --- |
| Agent | Its instructions, in `agents/<slug>.md` |
| Skill | Its folder, in `skills/<slug>/`, with a `SKILL.md` named after the slug |
| Pack | `packs/<slug>/skills/<name>/`, with a `LICENSE` and a `NOTICE.md` |
| Plug-in | None: it installs from its package source. See [List a plug-in](#list-a-plug-in) |

- Raise `version` whenever an entry or its files change. Installed copies offer the update when their version differs, and change only when the person accepts it.
- To rename an agent, change its `name`, keep its slug and add the old name to `previousNames`. Updating an installed copy that still has an old name renames it.
- Never reuse a slug. To retire an entry, remove it: installed copies keep working.
- An entry with `upstream` is copied from another repository at a pinned commit. Change the commit, then run `npm run vendor <slug>`. Don't edit those files by hand.
- `default: true` installs an entry once, on the first start.
- Chef skips an entry it can't read, such as an agent with an avatar that an older version doesn't have, and shows the others.
- The `dr-eggbot` agent and the `agent-designer` skill adapt [dr eggbot v2](https://grok.com/marketplace/bots/dr-eggbot-v2) by Lauren Tan (poteto). Its parts that need webhooks or routines are left out, because Chef has neither. The template states no license.

## List a plug-in

A plug-in goes in `chefPlugins`. Chef only installs a package whose `package.json` has a `chef` section, and only offers an entry whose `sdk` it satisfies. Keep `plugins` empty: only old versions of Chef use that list, and they can't run these plug-ins.

```json
{
  "slug": "chef-jar",
  "name": "Jar",
  "summary": "Keeps things in a jar",
  "description": "What it does, in a sentence or two.",
  "author": "Chef",
  "license": "MIT",
  "source": "npm:chef-jar",
  "parts": ["app"],
  "sdk": "^0.1.7"
}
```

`parts` lists what the package has: `app` for Chef's interface and `daemon` for its local service. Copy `sdk` from its `package.json`. `"example": true` tags it as an example, for a plug-in that people learn from. Before listing one, publish it and run `chef-plugin check --chef latest` on it.

## Example plug-ins

`examples/` holds small Chef plug-ins to try and to copy from:

| Example | What it does | What it shows |
| --- | --- | --- |
| [Mission board](examples/chef-mission-board) | A page with your missions in columns | A page, live data and actions |
| [House rules](examples/chef-house-rules) | Refuses commits and pull requests that break your team's rules | Changing what Chef does, and settings |
| [Decision log](examples/chef-decision-log) | Agents record what you decide, and look it up later | Tools and a skill for agents, and saved data |

They need Chef 0.4.0 or later. People install them from the Marketplace, which gets them from npm: to update one, raise its `version` and run `npm publish` in its folder. `npm run check:examples` builds and checks them.

## Change a connector

Edit `connectors.json` and add its logo as `logos/<slug>.svg`.

| Field | Meaning |
| --- | --- |
| `slug` | Its permanent name. Never change or reuse one: connected copies are linked by it. |
| `name`, `summary`, `description`, `author`, `category`, `setup` | What Chef shows. `setup` says what to do before connecting. |
| `url` | The address of the MCP server: https, or http on `127.0.0.1` for a desktop app. |
| `signIn` | `true` when the server signs people in with their browser. |
| `registry` | Its name in the [MCP Registry](https://registry.modelcontextprotocol.io), if the vendor publishes there. |

Try a real sign-in in Chef before listing a connector or merging a new address. No check here proves that a vendor accepts Chef.

What people who already connected it get:

- New text, category or logo: applied.
- New address on the same host: applied. They sign in again if the server asks for it.
- New host, or a change of `signIn`: Chef asks them first.
- Removed entry: their copy keeps working.

Chef skips an entry it can't read. For a change that older versions of Chef must not read, publish a new folder beside `v1`.

## Follow the MCP Registry

The `sync` workflow runs every six hours and compares each entry that has a `registry` name:

| In the registry | What the job does |
| --- | --- |
| The current address is still listed | Nothing, even if other addresses are listed too |
| One new address on the same host, which answers with the same sign-in | Commits and publishes it |
| A new host, several possible addresses, another sign-in method, or an address that doesn't answer | Opens a pull request |
| The server is missing, retired or has no usable address | Opens an issue |

It keeps one pull request per connector. Closing one without merging tells the job not to propose that change again. `npm run sync` shows what the job would do without changing anything.

## The copy in Chef

Chef ships only a copy of the connectors, for its first start and for offline use. Before a Chef release, refresh it as described in Chef's `marketplace/README.md`. Agents, skills, packs and plug-ins have no copy there: Chef downloads them, then keeps the last good download.
