# Release contract (v0.1.0)

This repository never publishes on a push to `main`. The only release trigger is a signed tag `v*` handled by `.github/workflows/release.yml`.

## Repository settings

- About -> Packages: disabled. Do not publish to GitHub Packages.
- Environment `npm-release` exists and requires manual reviewers.
- Tag protection or a ruleset restricts `v*` tags to maintainers.
- `package.json` -> `repository.url` stays `https://github.com/UTHEEDDIE/walkcheck.git`.

## npmjs.com Trusted Publishing

Configure the package trust relationship with these exact values:

- Provider: GitHub Actions
- Repository: `UTHEEDDIE/walkcheck`
- Workflow file: `release.yml`
- Environment: `npm-release`
- Allowed action: **stage publish only**. Leave `npm publish` disallowed.

Requirements:

- Node.js `>= 22.14.0`
- npm CLI `>= 11.15.0` for `npm stage publish`
- 2FA enabled on the npm account

For the first package, `npm stage publish` creates a `0.0.0-stage` placeholder and puts the real `0.1.0` tarball into the stage queue. A maintainer then reviews the tarball and approves it with 2FA on npmjs.com or with `npm stage approve <stage-id>`.

## Local verification

```bash
npm ci
npm run build
npm test
npm pack --dry-run
```

The tarball pulls runtime profiles from `policy-profiles/` and example-game profiles from `examples/`. Those directories are part of the package because the CLI reads them at runtime.
