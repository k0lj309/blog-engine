# Security Policy

## Reporting a vulnerability

Please **don't open a public issue** for security problems. Report them
privately through GitHub's
[private vulnerability reporting](https://github.com/k0lj309/blog-engine/security/advisories/new)
instead. Include what you found, how to reproduce it, and what an attacker
could do with it.

## Scope

blog-engine's intended deployment and trust boundaries are described in the
[Trust model](README.md#trust-model) section of the README. In short:

- The admin app is meant to be reachable only over an SSH tunnel or VPN,
  never directly from the internet.
- An admin account can run code during the site build (MDX is code), so
  "an admin can execute code" is by design, not a vulnerability.

Reports that matter most: anything that lets someone **without** an admin
account log in, read or write content or media, or affect the published
site, plus anything that leaks admin secrets into the public build.
