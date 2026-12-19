---
layout: docs
order: 2
tocHeading: 2
---

# Setup

Greenwood has a few options for getting a new project started. You can also check out our [_Getting Started_ guide](/guides/getting-started/) for a full walk-through of creating a simple blog site with Greenwood.

Greenwood requires Node.js v24.13.1 or later. We recommend using the latest LTS release.

## Init

The recommended way to start a new Greenwood project is with our **init** CLI, which will scaffold out a new project for you. It will also prompt you for setting up TypeScript, package manager selection, and more!

Just run a single command and then follow the prompts:

<!-- prettier-ignore-start -->

<app-ctc-block variant="shell" paste-contents="npx @greenwood/init@latest">

  ```shell
  $ npx @greenwood/init@latest
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

See the full list of all options by running with the `--help` command:

```shell
Usage: @greenwood/init [options]

Options:
  -V, --version           output the version number
  -y, --yes               Accept all default options
  --name <name>           Name and directory location to scaffold your application with
  --ts [choice]           Optionally configure your project with TypeScript (choices: "yes", "no")
  -i, --install <choice>  Install dependencies with the package manager of your choice (choices: "npm", "pnpm", "yarn", "no")
  -h, --help              display help for command
```

## Install

You can install the Greenwood CLI manually through your preferred package manager:

<!-- prettier-ignore-start -->
<app-ctc-block variant="runners">

  ```shell
  npm i -D @greenwood/cli@latest
  ```

  ```shell
  yarn add @greenwood/cli@latest --save-dev
  ```

  ```shell
  pnpm add -D @greenwood/cli@latest
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

## Commands

The CLI supports three commands, that can be easily mapped to npm scripts in your _package.json_. You'll also want to make sure you've set the `type` field to **module**:

- **develop** - Start Greenwood's local development server
- **build** - Build a Greenwood project for production
- **serve** - Start a production server for self-hosting a Greenwood build

<!-- prettier-ignore-start -->
<app-ctc-block variant="snippet" heading="package.json">

  ```json
  {
    "type": "module",
    "scripts": {
      "dev": "greenwood develop",
      "build": "greenwood build",
      "serve": "greenwood serve"
    }
  }
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->
