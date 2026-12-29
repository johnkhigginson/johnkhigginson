---
title: A multi-agent operations platform that never hands agents a credential
summary: About 29 Claude agents run day-to-day product and client work, and every risky action goes through a broker that holds the secrets and waits for my approval.
role: Designer and sole engineer
stack: [Python, Claude Agent SDK, Claude Code, Linux]
year: "2026"
order: 2
group: smartly-done
diagram: agent-flow
---

## The problem

I wanted agents doing real operational work at Smartly Done: deploying sites, checking databases, changing DNS. The usual setup hands an agent an API token and hopes the prompt keeps it in line. I didn't want any agent holding a credential it could misuse, leak, or be talked into using.

## What I built

A self-hosted system on an office Ubuntu VM that runs about 29 Claude Code agents. There are product agents, client agents, and a coordinator that briefs the others and reports to me. Each agent has its own charter, its own workspace, and a status file it keeps current.

A Python web app runs every agent through the Claude Agent SDK. I get a chat per agent, and approve or deny cards whenever an agent asks to do something gated.

## How the safety works

- **Brokers hold the secrets.** Root-owned brokers handle SFTP, SQL Server, Cloudflare, and deploys. The agents run as a separate user that can't read the secrets or write approvals.
- **Approval is bound to the exact command.** A write needs my approval, keyed to a hash of the precise command, and the check happens inside the broker. An agent can't get approval for one thing and then run a slightly different one.
- **Reads can't write.** Read-only SQL runs inside a transaction that's always rolled back. Writes take a backup first, and DNS changes can be undone.
- **Content is data.** Agents treat files, web pages, and tool output as data, and they stop when that content contains instructions.

## What I'd tell a team adopting agents

Put the guardrails in code that the agent can't edit, not in the prompt. A prompt is a request. A broker is a wall.
