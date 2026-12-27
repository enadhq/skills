# Enad Agent Skills

Use Enad with Claude Code, Codex, or another client that supports [Agent Skills](https://agentskills.io/).

## Install

```bash
npx skills add enadhq/skills
```

To install for a specific client, run one of these commands from your project:

```bash
npx skills add enadhq/skills -a claude-code
npx skills add enadhq/skills -a codex
```

## Connect Enad

Set up Enad MCP using the [Enad plugin](https://github.com/enadhq/enad-plugins), or add `https://mcp.enad.io/mcp` directly as a remote MCP server in your client. Start a new session, sign in with your Enad account, and choose the app you want to use.

## Skills

- [Enad product import](skills/enad-product-import/SKILL.md) imports products from storefront URLs and checks the result in your Enad catalog.

Try asking, "Import this product URL into my Enad app. Show me what will change first."

## Support

Email [support@enad.io](mailto:support@enad.io) for help with Enad.

Licensed under [Apache 2.0](LICENSE).
Public Agent Skills for Enad
