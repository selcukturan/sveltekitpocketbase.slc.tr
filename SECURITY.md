[🇹🇷 Türkçe](SECURITY.tr.md)

# Security Policy

## Supported versions

Security fixes go into the latest release only. The project is in `0.x`: update to the newest version before reporting.

| Version          | Supported |
| ---------------- | --------- |
| latest `0.2.x`   | ✅        |
| older / `-alpha` | ❌        |

## Reporting a vulnerability

Please **do not open a public issue** for security problems. Report privately instead:

1. Go to the repository's **Security** tab → **Report a vulnerability** ([direct link](https://github.com/selcukturan/sveltekitpocketbase.slc.tr/security/advisories/new)).
2. Describe the problem, the affected file or page, and the steps to reproduce it.

You can expect an initial response within a week. Once a fix is released, the report is published as a security advisory, with credit if you want it.

## Scope

- **In scope:** the code in this repository: remote functions, permission checks (ACL), PocketBase rules and hooks, session handling, the Docker and deployment files.
- **Out of scope:** vulnerabilities in SvelteKit, PocketBase or other dependencies (report them to those projects), and weaknesses of your own server setup.

## Live demo

[slc.web.tr](https://slc.web.tr) is a public demo: the demo account is shared on purpose and its data is reset every night. Please do not run load tests, scanners or brute-force attacks against it; requests are rate limited. For heavy testing, run the project locally ([Getting Started](docs/en/d04_getting_started.md)).
