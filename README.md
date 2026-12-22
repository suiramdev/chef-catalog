# Chef catalog

The connectors that [Chef](https://github.com/suiramdev/chef) lists in its Marketplace. Chef reads this list from GitHub Pages every few hours, so a change here reaches people without a Chef release:

<https://suiramdev.github.io/chef-catalog/v1/catalog.json>

## Change a connector

Edit `connectors.json`, add its logo as `logos/<slug>.svg`, then run `npm test` and `npm run build`. A push to `main` publishes it.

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

## Copy it into Chef

Chef ships a copy for its first start and for offline use. Before a Chef release, copy `categories`, `connectors` (without `logo`) and `updatedAt` as described in Chef's `marketplace/README.md`.
