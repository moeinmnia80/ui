# Publishing @moeinmnia/ui

The repo is release-ready; these steps need **your** accounts, so they cannot be automated from here.

## One-time setup
1. **npm account with 2FA.** `@moeinmnia` must be your npm username or an npm organization you own. Check: `npm whoami`, and `npm view @moeinmnia/ui` (a 404 means the package name is free).
2. **Push this project to https://github.com/moeinmnia80/ui.** `package.json` already points there (`repository`); provenance verifies it matches the repo that builds the package.
3. **First release by hand** (npm cannot configure trusted publishing for a package that does not exist yet):
   ```
   npm login
   npm run check && npm run check:css && npm run check:package
   npm publish --access public
   ```
4. **Trusted publisher:** on npmjs.com open the package → Settings → Trusted Publisher → GitHub Actions. Enter GitHub user `moeinmnia80`, repository `ui`, workflow file `publish.yml`, and environment `release`.
5. **GitHub environment:** Settings → Environments → create `release` (optionally require yourself as reviewer).
6. Optional hardening: in the package settings require 2FA and disallow token publishing.

## Every later release
1. Bump `version` in `package.json` and commit.
2. Create a GitHub Release whose tag is `v<version>` (the workflow fails if tag and version differ).
3. `publish.yml` runs every check, then `npm publish --provenance --access public` using a short-lived OIDC token.

## Verify after publishing
```
npm view @moeinmnia/ui
npx @moeinmnia/ui list
npm audit signatures    # in a project that installed it
```

## Not verified from the development environment
The workflows have never run on GitHub, and the browser checks (`check:css`) have only run on Chromium 138 locally.
