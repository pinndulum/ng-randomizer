# ng-randomizer

Angular demo for [`@joxnathan/mock-randomizer`](https://www.npmjs.com/package/@joxnathan/mock-randomizer). It shows practical ways to generate synthetic data for demos, unit tests, fixtures, and repeatable datasets.

Built by [pinndulum](https://github.com/pinndulum).

## Live demo

[https://pinndulum.github.io/ng-randomizer/](https://pinndulum.github.io/ng-randomizer/)

GitHub Pages serves the `gh-pages` branch. The published app uses the base href `/ng-randomizer/`, which matches that project URL.

## Tech stack

- Angular 21, standalone and zoneless
- TypeScript
- RxJS
- Angular Material and Angular CDK
- Bootstrap 5 and Bootstrap Icons
- SCSS
- [`@joxnathan/mock-randomizer`](https://www.npmjs.com/package/@joxnathan/mock-randomizer) 0.4.0

## Demo areas

- **Buzzwords**: custom word banks, URL query replay, and simple generated phrases.
- **Shakespeare Insults**: reusable word lists with browser speech synthesis.
- **Flip A Coin**: random choices, visual feedback, and aggregate outcome tracking.
- **Pseudo Identity**: realistic names, addresses, phone numbers, emails, time zones, and credit-card-shaped values.
- **Change Log History**: nested generated objects, generated arrays, seeded replay, and copyable JSON. Sample rows use a directory of staff names, offices, and addresses.
- **Mock DSL Fill**: interactive JSON DSL experimentation.
- **Pi Digits** and **World Clock**: deterministic reference pages.

## Run locally

Use Node.js 22, or another current Node.js release that supports Angular 21, plus npm.

```bash
npm install
npm start
```

Open `http://localhost:4200/`.

Production build:

```bash
npm run build
```

GitHub Pages build, with base href `/ng-randomizer/`:

```bash
npm run build:ghpages
```

Other checks:

```bash
npm run lint
npm run test:ci
```

`npm run lint:fix` applies ESLint autofixes.

## Configuration

`ng serve` loads `src/assets/config/config.dev.json`. Production builds, including GitHub Pages, load `src/assets/config/config.deploy.json`.

`env` is the runtime label. Use `Development`, `Acceptance`, or `Production`. The app lowercases that value. The committed deploy file is `Production`, which matches the public GitHub Pages site. Local development stays on `Development`.

Both files are copied into the static site. Keep them free of API keys, passwords, tokens, and private URLs. If a future host needs a different label, change `env` before that build. There is no secret to fill in for the public demo.

## GitHub Pages

Pushes to `master`, and manual runs from the Actions tab, use [`.github/workflows/pages.yml`](.github/workflows/pages.yml). The workflow installs dependencies, runs `npm run build:ghpages`, and publishes `dist/ng-randomizer/browser` to the existing `gh-pages` branch. Pull requests do not publish, so opening a pull request leaves the live site on its current build.

The repository already serves Pages from that branch and folder `/ (root)`. Leave that source in place. This workflow updates the same branch, so the live URL does not change.

Before the first automatic publish, confirm both of these repository settings:

1. Settings, Pages, Build and deployment: Deploy from a branch, branch `gh-pages`, folder `/ (root)`.
2. Settings, Actions, General, Workflow permissions: Read and write permissions. The workflow token needs write access to update `gh-pages`. If a run fails on permissions, the current site stays up. Grant write access and rerun the workflow.

A machine with a git remote named `gh` can still publish by hand:

```bash
npm run ghpages
```

That command builds with the same base href and output folder. The Actions workflow does not use the `gh` remote.

## Project notes

- Angular 21 standalone bootstrapping is used. The old root NgModule pattern has been removed.
- Line endings are CRLF through `.editorconfig` and `.gitattributes`.
- The style guide uses four-space indentation.
- The app is zoneless.
- The remaining `::ng-deep` usage is limited to the JSON editor integration, where third-party DOM styling requires it.

## Changelog

See [CHANGELOG.md](CHANGELOG.md).
