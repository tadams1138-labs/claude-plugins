---
name: dotnet-mcp
description: Use when building or debugging an MCP server in C# with the official ModelContextProtocol / ModelContextProtocol.AspNetCore SDK (2.x), designing resource subscriptions or server-to-client notifications over Streamable HTTP, choosing HttpServerTransportOptions.Stateless or SessionMode, or deciding how tool methods report errors to the model.
---

# MCP servers in C# (ModelContextProtocol SDK)

Last verified: 2026-12-17 against ModelContextProtocol.AspNetCore and ModelContextProtocol.Core 2.4.1 and 2.5.0 (XML docs and assembly strings).

## Streamable HTTP is stateless by default

The 2026-07-28 protocol revision removed sessions from Streamable HTTP (SEP-2567 dropped
`Mcp-Session-Id`; SEP-2575 dropped the `initialize` handshake). The SDK follows it:
`HttpServerTransportOptions.SessionMode` defaults to `Stateless`, and `Stateless` (a proxy over
`SessionMode`) defaults to `true`. Older samples and advice assume sessions.

In stateless mode:

- `McpSession.SessionId` is null; GET, DELETE and `/sse` endpoints are disabled.
- No unsolicited server-to-client messages: `notifications/resources/updated`,
  list-changed notifications and the like never reach the client.
- No server-to-client requests, so client sampling, elicitation and roots are unavailable.
- `ConfigureSessionOptions` and `RunSessionHandler` run on **every HTTP request**, not once per
  client. Keep them cheap and keep no per-client state in them.

Design for this:

- Make resources pull-only. Clients re-read; don't promise subscriptions.
- Don't build features on sampling or elicitation over HTTP.
- Opt back into sessions only for legacy `initialize`-handshake clients:
  `SessionMode = HttpServerSessionMode.StatefulForInitializeClients` keeps those clients on
  sessions and serves 2026-07-28 clients statelessly on the same endpoint. The session-only
  features stay unavailable to the 2026-07-28 clients. `Stateful` requires session affinity.
- Setting both `Stateless` and `SessionMode`: the last assignment wins. Set only `SessionMode`.

## Tool errors the model can act on

- Throw `ModelContextProtocol.McpException` from a tool method (or tool call filter) to return a
  normal `CallToolResult` with `isError: true` and your exception message. The model sees it and
  can correct its arguments.
- Any other exception becomes the generic `An error occurred invoking '<tool>'.` The model can't
  tell what went wrong.
- Map domain validation exceptions to `McpException` once, at the tool boundary. Don't throw
  `McpException` deep in domain code.
- The message goes to the remote client: keep secrets and internal detail out of it.
- Outside tool calls, `McpException` sets the JSON-RPC error message;
  `McpProtocolException` also sets the `McpErrorCode`.
