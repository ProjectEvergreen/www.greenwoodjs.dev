---
layout: docs
order: 2
tocHeading: 2
---

# Setup

Greenwood has a few options for getting a new project started. You can also check out our [_Getting Started_ guide](/guides/getting-started/) for a full walk-through of creating a simple blog site with Greenwood.

Greenwood supports NodeJS LTS version >= 22.18.0, with experimental [Deno support](#deno-experimental) that requires Deno >= 2.9.3.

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
  -i, --install <choice>  Install dependencies with the package manager of your choice (choices: "npm", "pnpm", "yarn", "deno", "no")
  -h, --help              display help for command
```

## Install

Create a _package.json_ with `"type": "module"` for either NodeJS or Deno. You can then install the Greenwood CLI manually through your preferred package manager:

For Deno, also create the [_deno.jsonc_ configuration below](#deno-experimental) before installing dependencies.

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

  ```shell
  deno add --dev npm:@greenwood/cli npm:@rollup/wasm-node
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

## Deno (Experimental)

> **Experimental:** Greenwood's Deno runtime support is expected to remain experimental. In its [October 9, 2026 announcement](https://deno.com/blog/cloudflare), Deno stated that its team is joining Cloudflare, with one more year of runtime bug fixes and security updates before ending development. Consider this timeline before adopting Deno for a new project. NodeJS remains the recommended runtime for Greenwood.

Install [Deno](https://docs.deno.com/runtime/getting_started/installation/) version >= 2.9.3 and verify your installation with `deno --version`. See our [Deno reference repo](https://github.com/ProjectEvergreen/greenwood-demo-adapter-deno-deploy) to see a complete working example.

To scaffold a project using Deno, run the init CLI and select Deno as the package manager. This configures _package.json_ scripts, creates _deno.jsonc_, and installs the dependencies:

<!-- prettier-ignore-start -->

<app-ctc-block variant="shell" paste-contents="deno run -A npm:@greenwood/init --install deno">

  ```shell
  $ deno run -A npm:@greenwood/init --install deno
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

For manual setup, keep dependencies and scripts in _package.json_ with `"type": "module"`, and create a _deno.jsonc_ in the project root before running the Deno install command above:

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet" heading="deno.jsonc">

  ```json
  {
    "preferPackageJson": true,
    "exclude": [".greenwood/", "public/"]
  }
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

- `preferPackageJson` keeps packages added with `deno add` in _package.json_.
- Run `deno install` to install an existing project's dependencies into _node_modules/_ and create or update _deno.lock_.
- Use `deno ci` for reproducible installs once the lockfile is checked into version control.

> Greenwood's [Deno custom import registration](/docs/pages/server-rendering/#deno) uses `@rollup/wasm-node` to work around native Rollup binding incompatibilities with loader hooks. The init CLI installs this package automatically when you select Deno. For manual setup, install it alongside `@greenwood/cli`, as shown above. See the [upstream tracking discussion](https://github.com/ProjectEvergreen/greenwood/discussions/1810).

Set the following scripts in your _package.json_:

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet" heading="package.json">

  ```json
  {
    "type": "module",
    "scripts": {
      "dev": "deno run --allow-read --allow-sys --allow-env --allow-write --allow-net --deny-ffi npm:@greenwood/cli develop",
      "build": "deno run --allow-read --allow-sys --allow-env --allow-write --allow-ffi npm:@greenwood/cli build",
      "serve": "greenwood serve"
    }
  }
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

Run these scripts with `deno task`:

```shell
deno task dev
deno task build
deno task serve
```

> The development command uses `--deny-ffi` so the optional macOS `fsevents` watcher falls back to polling without requesting FFI permission, matching [Greenwood's init behavior](https://github.com/ProjectEvergreen/greenwood/pull/1876). Keep `--allow-ffi` in the build command above so Rollup's native binding can load. Add permissions your application needs, such as `--allow-net` for build-time data fetching. For non-JavaScript imports during prerendering or SSR, add Greenwood's [Deno custom import registration](/docs/pages/server-rendering/#deno).

> Deno's language server may report diagnostics for CSS imports handled by Greenwood. See this [tracking issue](https://github.com/denoland/deno/issues/36583) for more information.

## Troubleshooting

### Deno Dependency Age

Deno >= 2.9 applies a [24-hour minimum dependency age](https://docs.deno.com/runtime/reference/deno_json/#minimum-dependency-age) by default. A freshly published Greenwood version can report "Could not find npm package" even when it exists. Wait until it meets that age, or add specific Greenwood packages you intend to install immediately to _deno.jsonc_:

```json
{
  "minimumDependencyAge": {
    "age": "P1D",
    "exclude": ["npm:@greenwood/cli", "npm:@greenwood/plugin-import-text"]
  }
}
```

Merge this field into your existing configuration and add any other Greenwood plugins you use to the list. The init CLI generates exceptions for the Greenwood packages it installs.

### Rollup Linux x64 GNU

<!-- if / when Greenwood bumps up Node 24, we can remove this message -->

If using npm, depending on the version, if you see an error like this in GitHub Actions or any hosting provider:

```shell
Error: Cannot find module @rollup/rollup-linux-x64-gnu. npm has a bug related to optional dependencies (https://github.com/npm/cli/issues/4828). Please try `npm i` again after removing both package-lock.json and node_modules directory.
```

Add [**@rollup/rollup-linux-x64-gnu**](https://www.npmjs.com/package/@rollup/rollup-linux-x64-gnu) as an [optional dependency to your _package.json_](https://stackoverflow.com/questions/79048814/github-action-is-failing-due-to-rollup-rollup-linux-x64-gnu):

<!-- prettier-ignore-start -->
<app-ctc-block variant="snippet" heading="package.json">

  ```json
  {
    "optionalDependencies": {
      "@rollup/rollup-linux-x64-gnu": "^4.50.0"
    }
  }
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->
