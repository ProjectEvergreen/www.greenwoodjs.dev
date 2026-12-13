---
title: Cloudflare
layout: guides
order: 2
tocHeading: 2
---

# Cloudflare

[**Cloudflare**](https://workers.cloudflare.com/) supports static hosting with Pages and serverless hosting of SSR pages and API routes with Workers.

> You can see a complete hybrid project example using Cloudflare Workers and Static Assets in our [reference repo](https://github.com/ProjectEvergreen/greenwood-demo-adapter-cloudflare).

## Static Hosting

For static hosting with [Cloudflare Pages](https://developers.cloudflare.com/pages), the easiest option is to follow their steps for integration with your [git hosting provider](https://developers.cloudflare.com/pages/get-started/git-integration/). With this, Cloudflare will automatically build and deploy your project when you push changes to your repo, as well as creating deploy previews for PRs.

> As part of the wizard, make sure you set a **build command** for your project, e.g. `npm run build`

You'll also want to add a _wrangler.toml_ file to the root of your project

<!-- prettier-ignore-start -->
<app-ctc-block variant="snippet" heading="wrangler.toml">

  ```toml
  # https://developers.cloudflare.com/pages/functions/wrangler-configuration/
  name = "<your-project-name>"
  pages_build_output_dir = "./public"
  compatibility_date = "2023-10-12"
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

That's it! That's all you should need to get started deploying Greenwood to Cloudflare Pages. ☁️

## Serverless

For serverless hosting of SSR pages and API routes, install [our Cloudflare adapter plugin](https://github.com/ProjectEvergreen/greenwood/tree/master/packages/plugin-adapter-cloudflare) and Cloudflare's CLI, [Wrangler](https://developers.cloudflare.com/workers/wrangler/).

<!-- prettier-ignore-start -->
<app-ctc-block variant="snippet">

  ```shell
  npm i -D @greenwood/plugin-adapter-cloudflare wrangler
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

Then add the adapter to your _greenwood.config.js_:

<!-- prettier-ignore-start -->
<app-ctc-block variant="snippet" heading="greenwood.config.js">

  ```js
  import { greenwoodPluginAdapterCloudflare } from "@greenwood/plugin-adapter-cloudflare";

  export default {
    plugins: [greenwoodPluginAdapterCloudflare()],
  };
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

For a Workers deployment, use the following _wrangler.toml_ at the root of your project, replacing the Pages configuration above if you have one. Update the project name and set the compatibility date to the date you create your project.

<!-- prettier-ignore-start -->
<app-ctc-block variant="snippet" heading="wrangler.toml">

  ```toml
  name = "my-greenwood-app"
  main = "./functions/worker.js"
  compatibility_date = "2026-10-03"
  compatibility_flags = ["new_module_registry"]
  no_bundle = true
  preview_urls = true

  [[rules]]
  type = "ESModule"
  globs = ["**/*.js"]
  fallthrough = true

  [assets]
  directory = "./public"
  binding = "ASSETS"

  [previews]
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

At build time, the adapter generates _functions/worker.js_ to handle your SSR pages and API routes. Static pages and assets are served from _public/_ through the `ASSETS` binding. The `no_bundle` setting and `ESModule` rule preserve Greenwood's generated bundles, while [`new_module_registry`](https://blog.cloudflare.com/workers-module-registry-nodejs/) provides the Node.js-compatible module loading behavior Greenwood relies on.

> Add _functions/_ to your project's _.gitignore_, since it contains generated build output.

### Build and Deploy

Connect your repository using [Cloudflare's Git integration](https://developers.cloudflare.com/workers/ci-cd/builds/) to automatically build and deploy your project when you push changes. Configure the [build settings](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/) with:

- **Build command**: `npm run build`, with a project build script that runs `greenwood build`
- **Deploy command**: `npx wrangler deploy`

![Cloudflare build settings showing the build, deploy, and preview commands with preview builds enabled](/assets/guides/cloudflare-build-settings.webp)

Make sure the Worker name in Cloudflare matches the `name` in your _wrangler.toml_.

> To preview your build locally in the Cloudflare Workers runtime, run `npm run build` followed by `npx wrangler dev`. See Cloudflare's [local development docs](https://developers.cloudflare.com/workers/local-development/) for more information.

### Deploy Previews

For [deploy previews](https://developers.cloudflare.com/workers/previews/), enable preview builds in your Git integration and use `npx wrangler preview` as the [preview command](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/#preview-command) (Wrangler 4.135.0 or newer). Cloudflare can then build your project and provide a preview URL for changes on non-production branches.

The `preview_urls` setting enables preview URLs on _workers.dev_, and the `[previews]` table provides a place for [preview-specific configuration](https://developers.cloudflare.com/workers/previews/configuration/).

### Isolation Mode

If your project uses [isolation mode](/docs/reference/configuration/#isolation-mode), Cloudflare requires an additional [Worker Loader binding](https://developers.cloudflare.com/dynamic-workers/getting-started/#configure-worker-loader) and a [Workers Paid plan](https://developers.cloudflare.com/dynamic-workers/pricing/). This applies whether isolation is enabled globally or for individual SSR pages or API routes.

Add the following bindings to _wrangler.toml_, including the preview binding if you use deploy previews:

<!-- prettier-ignore-start -->
<app-ctc-block variant="snippet" heading="wrangler.toml">

  ```toml
  [[worker_loaders]]
  binding = "GREENWOOD_ISOLATION"

  [[previews.worker_loaders]]
  binding = "GREENWOOD_ISOLATION"
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

> Each isolated request creates a billable Dynamic Worker, including requests to deploy previews.

### Lit SSR

If using [Lit](/guides/ecosystem/lit/), you can use our [Lit SSR plugin](/docs/plugins/lit-ssr/) alongside the Cloudflare adapter. The Lit renderer enables isolation for SSR pages by default, so the Worker Loader bindings and Workers Paid plan described above also apply.

See our [Lit SSR example PR](https://github.com/ProjectEvergreen/greenwood-demo-adapter-cloudflare/pull/12) for a complete setup that enables isolation globally for both SSR pages and API routes, including examples of rendering Lit components and hydrating HTML fragments on the client.
