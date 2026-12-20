---
title: Deno Deploy
layout: guides
order: 3
tocHeading: 2
---

# Deno Deploy

Greenwood can be deployed to [**Deno Deploy**](https://deno.com/deploy) for static and serverless hosting.

> **Experimental:** Greenwood's Deno Deploy support is expected to remain experimental. Deno has [announced its move to Cloudflare](https://deno.com/blog/cloudflare) and plans to shut down Deploy in April 2027.

Follow our [Deno setup steps](/docs/introduction/setup/#deno-experimental), then [connect your GitHub repository](https://docs.deno.com/deploy/getting_started/). Select **No Preset** and set the app directory to your project root. Add the appropriate deployment configuration below to your existing _deno.jsonc_. Deno Deploy will automatically build and deploy when you push changes to your repository.

![Deno Deploy application configuration](/assets/guides/deno-deploy-config.webp)

> You can see a complete hybrid project example in our [demonstration repo](https://github.com/ProjectEvergreen/greenwood-demo-adapter-deno-deploy).

## Static Hosting

For static hosting, configure Deno Deploy to serve the _public/_ build output:

<!-- prettier-ignore-start -->
<app-ctc-block variant="snippet" heading="deno.jsonc">

  ```json
  {
    "deploy": {
      "install": "deno ci",
      "build": "deno task build",
      "runtime": {
        "type": "static",
        "cwd": "./public"
      }
    }
  }
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

## Serverless

For SSR pages and API routes, install [Greenwood's Deno Deploy adapter](https://github.com/ProjectEvergreen/greenwood/tree/master/packages/plugin-adapter-deno-deploy):

<!-- prettier-ignore-start -->
<app-ctc-block variant="snippet">

  ```shell
  deno add --dev npm:@greenwood/plugin-adapter-deno-deploy
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

Then add the adapter to your _greenwood.config.js_:

<!-- prettier-ignore-start -->
<app-ctc-block variant="snippet" heading="greenwood.config.js">

  ```js
  import { greenwoodPluginAdapterDenoDeploy } from "@greenwood/plugin-adapter-deno-deploy";

  export default {
    plugins: [greenwoodPluginAdapterDenoDeploy()],
  };
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

The adapter generates _.deno-deploy/server.js_ during the build and serves static files from _public/_ by default. Configure Deno Deploy to run this entrypoint:

<!-- prettier-ignore-start -->
<app-ctc-block variant="snippet" heading="deno.jsonc">

  ```json
  {
    "deploy": {
      "install": "deno ci",
      "build": "deno task build",
      "runtime": {
        "type": "dynamic",
        "entrypoint": "./.deno-deploy/server.js",
        "cwd": "."
      }
    }
  }
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

## Caveats

- **Runtime flags:** Deploy [does not accept custom runtime flags](https://docs.deno.com/deploy/reference/runtime/), including `--unstable-*`. For CSS imports that require these flags, use the [Import Text plugin](https://github.com/ProjectEvergreen/greenwood/tree/master/packages/plugin-import-text), as in the demonstration repo.
- **Lit SSR:** If routes register the same custom element and cause duplicate `customElements.define` errors, enable [isolation mode](/docs/reference/configuration/#isolation-mode) or guard registration with `customElements.get`.
