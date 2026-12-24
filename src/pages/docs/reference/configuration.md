---
layout: docs
order: 1
tocHeading: 2
---

# Configuration

This section details all the supported configuration options available with **Greenwood**, which you can define in a _greenwood.config.js_ file at root of your project.

Below is a _greenwood.config.js_ file reflecting default values:

```js
import os from "node:os";

/** @type {import('@greenwood/cli').Config} */
export default {
  activeContent: false,
  basePath: "",
  concurrency: os.availableParallelism(),
  devServer: {
    extensions: [],
    hud: true,
    port: 1984,
    host: "localhost",
  },
  isolation: false,
  layoutsDirectory: "layouts", // e.g. ./src/layouts
  optimization: "default",
  pagesDirectory: "pages", // e.g. ./src/pages
  plugins: [],
  polyfills: {
    importAttributes: null, // e.g. ['css', 'json']
    importMaps: false,
  },
  port: 8080,
  prerender: false,
  staticExport: false,
  staticRouter: false,
  useTsc: false,
  workspace: new URL("./src/", import.meta.url),
};
```

## Active Content

To enable support for Greenwood's [Content as Data](/docs/content-as-data/) capabilities, set the `activeContent` flag to `true`.

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet">

  ```js
  export default {
    activeContent: true,
  };
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

## Base Path

There are cases where an application might be deployed and hosted from a "sub" path that acts as the relative "web root". (GitHub Pages is an example of this)

So with a URL of _http://www.example.com/app-a/_, the _basePath_ would be set as follows:

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet">

  ```js
  export default {
    basePath: "/app-a",
  };
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

This would then configure Greenwood's routing and `<script>` / `<link>` tags to reference this segment automatically:

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet">

  ```html
  <script type="module" src="/app-a/some-script.a243dccss.js"></script>
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

For convenience, the value of **basePath** will also be made available as a global variable in the `<head>` of your pages:

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet">

  ```html
  <script data-gwd="base-path">
    globalThis.__GWD_BASE_PATH__ = "/app-a";
  </script>
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

> User content, like `<a>` and `<img>` tags will still require manually prefixing the `basePath` in your application code.

## Concurrency

The **concurrency** option limits the number of pages Greenwood renders at the same time during a build, as well as concurrent asset bundling operations. It must be an integer greater than zero and defaults to [`os.availableParallelism()`](https://nodejs.org/docs/latest-v24.x/api/os.html#osavailableparallelism), which estimates the parallelism available to the runtime.

Lowering this value can help reduce resource usage in constrained environments, such as CI runners or lower powered machines. For example, to process one page or bundle at a time:

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet" heading="greenwood.config.js">

  ```js
  export default {
    concurrency: 1,
  };
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

> _Custom renderer plugins using `customUrl` manage their own prerendering concurrency. See the [Renderer API documentation](/docs/reference/plugins-api/#renderer) for how to honor this setting in a custom renderer._

## Dev Server

Configuration for Greenwood's development server is available using the `devServer` object, including the following options:

- **extensions**: Provide an array of extensions to watch for changes and reload the live server with. By default, Greenwood will already watch all "standard" web assets (HTML, CSS, JS, etc) it supports by default, as well as any extensions set by [resource plugins](/docs/reference/plugins-api/#resource) you are using in your _greenwood.config.js_.
- **hud**: The HUD option ([_head-up display_](https://en.wikipedia.org/wiki/Head-up_display)) is some additional HTML added to your site's page when Greenwood wants to help provide information to you in the browser. For example, if your HTML is detected as malformed, which could break the parser. Set this to `false` if you would like to turn it off.
- **port**: Set the preferred port when starting the dev server (default: `1984`). If the port is already in use, Greenwood tries the next higher port until an available one is found.
- **proxy**: A set of paths to match and re-route to other hosts. A key matches from the start of the request path, after the [basePath](#base-path) if one is set, and only up to a `/` or the end of the path. So `/api` matches `/api` and `/api/users`, but not `/api-docs/` or `/blog/api/`. A key that ends in `/`, like `/api/`, only matches paths under it. The request path, without the basePath, is appended to the host. When more than one key matches, the last one wins, so highest specificity should go at the end.

Below is an example configuration:

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet">

  ```js
  export default {
    devServer: {
      extensions: ["txt"],
      port: 3000,
      proxy: {
        "/api": "https://stage.myapp.com",
        "/api/foo": "https://foo.otherdomain.net",
      },
    },
  };
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

## Isolation Mode

If running Greenwood as a server in production with the `greenwood serve` command, it may be desirable to isolate the server rendering of SSR pages and API routes from the global runtime process. This is a common assumption for many Web Component libraries that may aim to more faithfully honor the browser's native specification on the server.

Examples include:

- _Custom Elements Registry_ - Per the spec, a custom element can only be defined once using `customElements.define`.
- _DOM Shims_ - These often assume a globally unique runtime, and so issues can arise when these DOM globals are repeatedly loaded and initialized into the global space

> See these discussions for more information
>
> - https://github.com/ProjectEvergreen/greenwood/discussions/1117
> - https://github.com/ProjectEvergreen/wcc/discussions/145

As servers have to support multiple clients (as opposed to a browser tab only serving one client at a time), Greenwood offers an isolation mode that can be used to run SSR pages and API routes in their own context per request.

To configure an entire project for this, simply set the flag in your _greenwood.config.js_:

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet">

  ```js
  export default {
    isolation: true, // default value is false
  };
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

Optionally, you can opt-in on a per SSR page / API route basis by exporting an `isolation` option:

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet" heading="src/pages/products.js">

  ```js
  export const isolation = true;
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

## Layouts Directory

By default the directory Greenwood will use to look for your layouts is in _layouts/_. It is relative to your [user workspace](/docs/reference/configuration/#workspace) setting, just like the _pages/_ directory.

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet">

  ```js
  export default {
    layoutsDirectory: "layouts", // Greenwood will look for layouts at src/layouts/
  };
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

## Optimization

Greenwood provides a number of different ways to send hints to Greenwood as to how JavaScript and CSS tags in your HTML should get loaded by the browser. Greenwood supplements, and builds up on top of existing [resource "hints" like `preload` and `prefetch`](https://developer.mozilla.org/en-US/docs/Web/HTML/Preloading_content).

| Option      | Description                                                                                                                                                                                                                                           | Use Cases                                                                                                                                                                                    |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **default** | Will add a preload **link** tag for every **script** or **link** tag in the **head** of your HTML, setting the `preload` attribute for styles and the `modulepreload` attribute for scripts. This setting will also minify all your JS and CSS files. | General purpose.                                                                                                                                                                             |
| **inline**  | Using this setting, all your **script** and **link** tags will get inlined right into your HTML.                                                                                                                                                      | For sites with smaller payloads, this could work best as with inlining, you do so at the expense of long-term caching.                                                                       |
| **none**    | With this setting, _none_ of your JS or CSS will be minified at all.                                                                                                                                                                                  | The best choice if you want to handle everything yourself through custom [Resource plugins](/docs/reference/plugins-api/#resource).                                                          |
| **static**  | Only for **script** tags, but this setting will remove **script** tags from your HTML.                                                                                                                                                                | If your Web Components only need a single render just to emit some static HTML, or are otherwise not dynamic or needed at runtime, this will help ship unnecessary JavaScript to the client. |

> Additional improvements and considerations include adding [**none** override support](https://github.com/ProjectEvergreen/greenwood/discussions/545#discussioncomment-957320), [SSR + hydration](https://github.com/ProjectEvergreen/greenwood/discussions/576), and [side effect free layouts and pages](https://github.com/ProjectEvergreen/greenwood/discussions/644).

Here is an example of setting the **inline** setting:

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet">

  ```js
  export default {
    optimization: "inline",
  };
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

### Overrides

Additionally, you can apply overrides on a per `<link>` or `<script>` tag basis by adding a custom `data-gwd-opt` attribute to your HTML. The following is supported for JavaScript and CSS.

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet">

  ```html
  <!-- Javascript -->
  <script type="module" src="/path/to/file1.js" data-gwd-opt="static"></script>
  <script type="module" src="/path/to/file2.js" data-gwd-opt="inline"></script>

  <!-- CSS -->
  <link rel="stylesheet" href="/path/to/file1.css" data-gwd-opt="inline" />
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

## Pages Directory

By default the directory Greenwood will use to look for your local content is _pages/_. It is relative to your [user workspace](/docs/reference/configuration/#workspace) setting.

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet">

  ```js
  export default {
    pagesDirectory: "docs", // Greenwood will look for pages at ./src/docs/
  };
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

## Plugins

This takes an array of plugins either [created already](/docs/plugins/) by the Greenwood team, or one you [made yourself](/docs/reference/plugins-api/).

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet">

  ```js
  import { greenwoodCssModulesPlugin } from "@greenwood/plugin-css-modules";

  export default {
    plugins: [greenwoodCssModulesPlugin()],
  };
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

## Polyfills

Greenwood provides polyfills for a few Web APIs out of the box.

### Import Maps

> Only applies to development mode.

If you are developing with Greenwood in a browser that doesn't support [import maps](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/script/type/importmap#browser_compatibility), with this flag enabled, Greenwood will add the [**ES Module Shims**](https://github.com/guybedford/es-module-shims) polyfill to provide support for import maps.

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet">

  ```js
  export default {
    polyfills: {
      importMaps: true,
    },
  };
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

### Import Attributes

[Import Attributes](https://github.com/tc39/proposal-import-attributes), which are the underlying mechanism for supporting [CSS](https://web.dev/articles/css-module-scripts) and [JSON](https://github.com/tc39/proposal-json-modules) module scripts, are not widely supported in [all browsers yet](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules#browser_compatibility). Greenwood can enable this in a browser compatible way by specifying which attributes you want handled. In both cases, Greenwood bundles these as ES Modules and will strip the attributes syntax.

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet">

  ```js
  export default {
    polyfills: {
      importAttributes: ["css", "json"],
    },
  };
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

In the case of CSS, Greenwood will inline and export your CSS as a [Constructable Stylesheet](https://web.dev/articles/constructable-stylesheets)

So given this usage:

<!-- eslint-disable no-unused-vars -->

```js
import sheet from "./styles.css" with { type: "css" };
```

<!-- eslint-enable -->

The fallback will become this:

```js
const sheet = new CSSStyleSheet();
sheet.replaceSync(" /* ... */ ");
export default sheet;
```

For JSON, Greenwood will simply export an object.

So this usage:

<!-- eslint-disable no-unused-vars -->

```js
// this
import data from "./data.css" with { type: "json" };
```

<!-- eslint-enable -->

Will fallback to this:

```js
export default {
  /* ... */
};
```

## Port

Unlike the port option for [`devServer`](#dev-server) configuration, this option sets the preferred port for your production server when running `greenwood serve` (default: `8080`). If the port is already in use, Greenwood tries the next higher port until an available one is found.

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet">

  ```js
  export default {
    port: 8181,
  };
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

## Prerender

When set to `true` (default is `false`), [Greenwood prerenders](/docs/reference/rendering-strategies/#prerendering) your pages and layouts by executing their browser JavaScript on the server during development and at build time. Greenwood uses [**WCC**](https://github.com/ProjectEvergreen/wcc) as the default renderer.

For SSR routes, this prerenders the application shell, such as a header or footer Web Component loaded through a `<script>` tag. Unless the route is exported as static HTML, the page content still renders on each request.

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet">

  ```js
  export default {
    prerender: true,
  };
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

You can override this setting for individual HTML or markdown pages through [frontmatter](/docs/content-as-data/frontmatter/#prerender), or through an [SSR page export or `getFrontmatter`](/docs/pages/server-rendering/#prerender), using `true` to opt in or `false` to opt out.

Code executed during prerendering should be isomorphic, meaning it can run safely in both the browser and on the server. See our [Rendering Strategies docs](/docs/reference/rendering-strategies/#isomorphic-code) to learn more.

> You can combine this with ["static" components](/docs/reference/configuration/#optimization) so that you can just do single pass rendering of your Web Components and get their output as static HTML and CSS without having to ship any runtime JavaScript! Scripts marked with `data-gwd-opt="static"` are removed from the HTML during development as well as from the production build.

## Static Export

When set to `true`, Greenwood renders SSR pages at build time and outputs static HTML files. This allows you to use Greenwood's server rendering APIs while deploying to a static hosting provider. Changes to the underlying data require a new build. The default is `false`.

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet" heading="greenwood.config.js">

  ```js
  export default {
    staticExport: true,
  };
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

You can override this setting for an individual SSR page by exporting `staticExport` or returning it from `getFrontmatter`, using `true` to opt in or `false` to opt out. See our [SSR docs](/docs/pages/server-rendering/#static-export) for examples.

## Static Router

> ⚠️ _This feature is experimental. Please follow along with [our discussion](https://github.com/ProjectEvergreen/greenwood/discussions/1033) to learn more._

Setting the `staticRouter` option to `true` will add a small router runtime in production for static pages to prevent needing full page reloads when navigation between pages that share a layout. For example, the Greenwood website is entirely static, outputting an HTML file per page however, if you navigate from the _Docs_ page to the _Getting Started_ page, you will notice the site does not require a full page load. Instead, the router will just swap out the content of the page much like client-side SPA router would. This technique is similar to how projects like [**pjax**](https://github.com/defunkt/jquery-pjax) and [**Turbolinks**](https://github.com/turbolinks/turbolinks) work, and like what you can see on websites like GitHub.

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet">

  ```js
  export default {
    staticRouter: true,
  };
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

## Use TypeScript Compiler

> ⚠️ This feature is currently not supported with TypeScript >= 7.x. Please see [this issue](https://github.com/ProjectEvergreen/greenwood/issues/1702) for more information and to follow along with the work.

Depending on the TypeScript features / JavaScript syntax you're using, you may need more then just Greenwood's default capability of only type _stripping_. For these cases where you want to use the full TypeScript compiler for transpilation, you'll want to [setup TypeScript for Greenwood](/docs/resources/typescript/) and set the `useTsc` flag.

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet" heading="greenwood.config.ts">

  ```js
  export default {
    useTsc: true,
  };
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

> At this time, _greenwood.config.ts_ does not support `tsc` processing. You can follow along with [this discussion](https://github.com/ProjectEvergreen/greenwood/discussions/1453) to get updates and provide feedback on this capability.

## Workspace

Path to where all your project files will be located, provided a valid `URL`. Default is `new URL('./src', import.meta.url)` relative to the project's root, where the _greenwood.config.js_ file is located.

For example, to change the workspace to be _www/_:

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet">

  ```js
  export default {
    workspace: new URL("./www/", import.meta.url),
  };
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

> Please note the trailing `/` here as for ESM, as paths must end in a `/` for directories.
