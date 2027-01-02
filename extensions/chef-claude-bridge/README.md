# Claude bridge

A [Pi](https://pi.dev) extension that lets [Chef](https://github.com/suiramdev/chef) use Claude Code as a model provider. It runs Claude models through the `claude` command installed on your computer, with the account it is signed in to.

## Install

1. Install [Claude Code](https://code.claude.com/docs) and run `claude` once in a terminal to sign in.
2. In Chef, open **Marketplace › Plug-ins** and install `chef-claude-bridge`. You need `npm` on your `PATH`.
3. Choose a **Claude Code** model in the model picker.

Installing also downloads Anthropic's [Claude Agent SDK](https://www.npmjs.com/package/@anthropic-ai/claude-agent-sdk) from npm. The SDK is not part of this package and is under [Anthropic's terms](https://code.claude.com/docs/en/legal-and-compliance).

If `claude` isn't on your `PATH`, set `provider.pathToClaudeCodeExecutable` in `<data>/pi/agent/claude-bridge.json`.

## Models

The plug-in asks Claude Code which models your account can use, so a new Claude model appears without an update of Chef or of this plug-in. Until Chef knows that model, its limits and price are those of the closest earlier model of the same family. The list is kept in `<data>/pi/agent/claude-bridge-models.json`.

## How a conversation continues

The plug-in keeps a copy of Claude Code's transcript in Pi's session file, next to the messages. After a restart, a rewind or a fork, Claude continues from that copy, so the earlier messages and Claude's thinking stay the same and its prompt cache can still apply. The copy makes the session file about twice as large. It is part of the session, and nothing is saved in Claude Code's own folder.

Without a usable copy, such as after a compaction or in a mission started with an older version, the plug-in rebuilds the conversation from the messages, without the thinking. This also happens the first time a mission uses another Claude model.

## Work on it

In a development copy of Chef, use **Add plug-in** with the full path to this folder. Its tests run in [Chef's repository](https://github.com/suiramdev/chef), in `apps/daemon/tests/pi-claude-bridge.test.ts`, against the commit of this repository that Chef's root `package.json` pins as `chef-catalog`.

## Publish

Raise `version` in `package.json`, then run this from this folder, signed in to npm:

```bash
npm publish
```

Chef offers the new version to people who installed the plug-in.

## License

[MIT](LICENSE)
