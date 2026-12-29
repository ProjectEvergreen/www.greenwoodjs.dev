---
layout: guides
order: 3
tocHeading: 2
---

# Storybook

[**Storybook**](https://storybook.js.org/) is a developer tool for authoring components in isolation with interactive demonstrations and documentation. This guide will give a high level overview of setting up Storybook and integrating with any Greenwood specific features.

> You can see an example (this website's own repo!) [here](https://github.com/ProjectEvergreen/www.greenwoodjs.dev).

## Setup

> _This guide assumes Storybook v10+_

We recommend using the [Storybook CLI](https://storybook.js.org/docs/get-started/install) to setup a project from scratch using the Web Components template:

<!-- prettier-ignore-start -->

<app-ctc-block variant="shell" paste-contents="npm create storybook@latest -- --type web_components">

  ```shell
  # npm requires a -- between arguments
  $ npm create storybook@latest -- --type web_components
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

> See our Vitest docs for additional configuration examples to support [Import Attributes](/guides/ecosystem/vitest/#import-attributes) and [Greenwood resource plugins](/guides/ecosystem/vitest/#resource-plugins) usage in your components. For that guide, you'll be updating a _vite.config.js_ file instead.

## Usage

You should now be good to start writing your first story! 📚

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet" heading="src/components/footer/footer.js">

  ```js
  export default class Footer extends HTMLElement {
    connectedCallback() {
      this.innerHTML = `
        <footer>
          <h4>Greenwood</h4>
          <img src="/assets/my-logo.webp" />
        </footer>
      `;
    }
  }

  customElements.define("app-footer", Footer);
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet" heading="src/components/footer/footer.stories.js">

  ```js
  import { html } from 'lit';
  import './footer.js';

  const meta = {
    title: 'Components/Footer',
  };

  export default meta;

  export const Primary = () => {
    return html`<app-footer></app-footer>`;
  };
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

## Static Assets

To help with resolving any static assets used in your stories, you can configure [`staticDirs`](https://storybook.js.org/docs/api/main-config/main-config-static-dirs) to point to your Greenwood workspace.

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet" heading=".storybook/main.js">

  ```js
  const config = {
    staticDirs: ["../src"],
  };

  export default config;
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

## PostCSS

If you are using Greenwood's [PostCSS plugin](/docs/plugins/postcss/), you'll need to create a secondary CommonJS compatible configuration file for Storybook.

So if your current _postcss.config.js_ looks like this:

```js
export default {
  plugins: [(await import("tailwindcss")).default, (await import("autoprefixer")).default],
};
```

You'll want to create a CommonJS version with the following name, depending on which version of Storybook you are using:

- Storybook >= 8 - _postcss.config.cjs_
- Storybook <= 7 - _.postcssrc.js_

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet">

  ```js
  module.exports = {
    plugins: [require("tailwindcss"), require("autoprefixer")],
  };
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

## Content as Data

Greenwood's [Content as Data client](/docs/content-as-data/data-client/) requests page data from the Greenwood development server. You can use [Mock Service Worker (MSW)](https://mswjs.io/) and its [Storybook addon](https://github.com/mswjs/msw-storybook-addon) to return fixture data without running that server.

1. Install MSW 2 and the Storybook addon

   <!-- prettier-ignore-start -->

   <app-ctc-block variant="runners">

   ```shell
   npm i -D msw@2 msw-storybook-addon@3
   ```

   ```shell
   yarn add msw@2 msw-storybook-addon@3 --save-dev
   ```

   ```shell
   pnpm add -D msw@2 msw-storybook-addon@3
   ```

   ```shell
   deno add --dev npm:msw@2 npm:msw-storybook-addon@3
   ```

   </app-ctc-block>

   <!-- prettier-ignore-end -->

1. Add the addon to your existing Storybook configuration and serve MSW's worker script at the root of Storybook. Keep any existing entries in `addons` and `staticDirs`.

   <!-- prettier-ignore-start -->

   <app-ctc-block variant="snippet" heading=".storybook/main.js">

   ```js
   import { fileURLToPath } from "node:url";

   export default {
     addons: ["msw-storybook-addon"],
     staticDirs: [fileURLToPath(import.meta.resolve("msw/mockServiceWorker.js"))],
   };
   ```

   </app-ctc-block>

   <!-- prettier-ignore-end -->

1. For stories written in Component Story Format 3 (CSF 3), add the loader to start the worker before each story renders.

   <!-- prettier-ignore-start -->

   <app-ctc-block variant="snippet" heading=".storybook/preview.js">

   ```js
   import { mswLoader } from "msw-storybook-addon/csf3";

   export default {
     loaders: [mswLoader()],
   };
   ```

   </app-ctc-block>

   <!-- prettier-ignore-end -->

1. Define a request handler for your story. This example returns the pages that `getContentByRoute("/blog/")` would request using Greenwood's default development port.

   <!-- prettier-ignore-start -->

   <app-ctc-block variant="snippet" heading="blog-posts-list.stories.js">

   ```js
   import "./blog-posts-list.js";
   import { http, HttpResponse } from "msw";
   import pages from "../../stories/mocks/graph.json" with { type: "json" };

   export default {
     parameters: {
       msw: [
         http.get("http://localhost:1984/___graph.json", () =>
           HttpResponse.json(pages.filter((page) => page.route.startsWith("/blog/"))),
         ),
       ],
     },
   };

   export const Primary = () => "<app-blog-posts-list></app-blog-posts-list>";
   ```

   </app-ctc-block>

   <!-- prettier-ignore-end -->

> To create the fixture for this example, run `greenwood build` and copy _graph.json_ from the build output directory to _src/stories/mocks/graph.json_.
