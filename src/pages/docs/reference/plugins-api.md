---
title: Plugins API
label: Plugins API
layout: docs
order: 2
tocHeading: 2
---

# Plugins API

Below are the various plugin types you can use to extend and further customize Greenwood.

> Types are available for all plugin constructs. Please see our [reference docs](/docs/reference/appendix/#types) to learn more.

## Overview

Each plugin must return a function that has the following three properties:

- **name**: A string to give your plugin a name and used for error handling and logging output
- **type**: A string to specify to Greenwood the type of plugin. Right now the current supported plugin types are:
  - **Adapter**
  - **Context**
  - **Copy**
  - **Renderer**
  - **Resource**
  - **Rollup**
  - **Server**
  - **Source**
- **provider**: A function that will be invoked by Greenwood that can accept a [**compilation**](/docs/reference/appendix/#compilation) param to provide read-only access to Greenwood's state and configuration.

Here is an example of creating a plugin in a _greenwood.config.js_:

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet">

  ```js
  export default {
    plugins: [
      (options) => {
        return {
          name: "my-plugin",
          type: "resource",
          provider: (compilation) => {
            // do stuff here
            console.log({ options, compilation })
          },
        };
      },
    ],
  };
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

The **provider** function takes a Greenwood [**compilation** object](/docs/reference/appendix/#compilation) consisting of the following properties:

- **config** - Current values for of Greenwood's [configuration](/docs/reference/configuration/) settings
- **graph** - All the pages in your project per Greenwood's [Content as Data page schema](/docs/content-as-data/pages-data/)
- **context** - Access to relevant build directories like project workspace, output directory, etc

## Package Resolution

Package resolution has two parts: choosing where to resolve from, and locating the file you need.

### Choose a Base

Use the location of the code that owns the dependency:

| Dependency owner   | Resolution base                        |
| ------------------ | -------------------------------------- |
| The running plugin | `import.meta.url`                      |
| The user project   | `compilation.context.projectDirectory` |
| Another package    | That package's manifest URL            |

The configured source directory, `userWorkspace`, may differ from the project directory.

### Locate Package Assets

For files shipped inside your plugin, construct a URL relative to the plugin module. For assets inside another package, find its root directory first. This works even when the package has no JavaScript entry point.

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet">

  ```js
  import { getPackageRoot } from "@greenwood/cli/src/lib/node-modules-utils.js";

  // A file shipped with this plugin.
  export const clientUrl = new URL("./client.js", import.meta.url);

  // A file shipped with one of this plugin's dependencies.
  const packageRoot = getPackageRoot("some-package", import.meta.url);
  export const dependencyUrl = new URL("./dist/client.js", packageRoot);
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

### Resolve Module Entry Points

Use the ESM resolver when you need a package's entry point selected through its export or import map. Supply an explicit file URL base and pass the returned URL to the runtime import, including on Windows.

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet">

  ```js
  import { resolve } from "@greenwood/cli/src/lib/vendor/import-meta-resolve.js";

  export function loadExtension(compilation, specifier) {
    const parent = compilation.context.projectDirectory;
    const entryUrl = resolve(specifier, parent);

    return import(entryUrl);
  }
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

This vendored resolver uses the node and import conditions. Custom loader hooks and runtime import maps are not applied during resolution.

### Create Browser URLs

Browser paths serve two purposes:

- `/node_modules/` locates a package asset from the user project.
- `/~` preserves a file location that Greenwood or a plugin has already resolved.

Use the resource helpers to convert between file URLs and resolved browser paths:

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet">

  ```js
  import {
    fileUrlToResolvedPrefixPath,
    resourcePathToFileUrl,
  } from "@greenwood/cli/src/lib/resource-utils.js";

  const clientUrl = new URL("./client.js", import.meta.url);
  const browserPath = fileUrlToResolvedPrefixPath(clientUrl);
  const restoredUrl = resourcePathToFileUrl(browserPath);

  console.log({ browserPath, restoredUrl });
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

When adding [import map entries](/docs/introduction/web-standards/#import-maps), preserve these resolved locations so the correct files are used even in monorepos or when multiple package versions are installed.

## Adapter

Adapter plugins are designed with the intent to be able to post-process the Greenwood standard build output. For example, moving [build output files](/docs/reference/appendix/#build-output) around into the desired location for a specific hosting provider, like Vercel or AWS.

### Usage

An adapter plugin is simply an `async` function that gets invoked by the Greenwood CLI after all assets, API routes, and SSR pages have been built and optimized. With access to the compilation, you can also process all these files to meet any additional format / output targets.

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet">

  ```js
  /** @type {import("@greenwood/cli").AdapterPlugin} */
  const greenwoodPluginMyPlatformAdapter = () => {
    return {
      type: "adapter",
      name: "plugin-adapter-my-platform",
      provider: () => {
        return async () => {
          // run your code here....
        };
      },
    };
  };

  export { greenwoodPluginMyPlatformAdapter };
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

### Example

The most common use case is to "shim" in a hosting platform handler function in front of Greenwood's, which is based on standard `Request` / `Response` objects. In addition, producing any hosting provided specific metadata is also doable at this stage.

Here is an example of the "generic adapter" created for Greenwood's own internal test suite.

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet" heading="my-resource-plugin.js">

  ```js
  import fs from "node:fs/promises";
  import { checkResourceExists } from "../../../../cli/src/lib/resource-utils.js";

  function generateOutputFormat(id, type) {
    const path = type === "page" ? `/${id}.route` : `/api/${id}`;
    const ref = id.replace(/-/g, "").replace(/\//g, "");

    return `
      import { handler as ${ref} } from '../public${path}.js';

      export async function handler (request) {
        const { url, headers } = request;
        const req = new Request(new URL(url, \`http://\${headers.host}\`), {
          headers: new Headers(headers)
        });

        return await ${ref}(req);
      }
    `;
  }

  async function genericAdapter(compilation) {
    const adapterOutputUrl = new URL("./adapter-output/", compilation.context.projectDirectory);
    const ssrPages = compilation.graph.filter((page) => page.isSSR);
    const apiRoutes = compilation.manifest.apis;

    if (!(await checkResourceExists(adapterOutputUrl))) {
      await fs.mkdir(adapterOutputUrl);
    }

    for (const page of ssrPages) {
      const { id } = page;
      const outputFormat = generateOutputFormat(id, "page");

      await fs.writeFile(new URL(`./${id}.js`, adapterOutputUrl), outputFormat);
    }

    for (const [key] of apiRoutes) {
      const { id } = apiRoutes.get(key);
      const outputFormat = generateOutputFormat(id, "api");

      await fs.writeFile(new URL(`./api-${id}.js`, adapterOutputUrl), outputFormat);
    }
  }

  const greenwoodPluginAdapterGeneric = (options = {}) => [
    {
      type: "adapter",
      name: "plugin-adapter-generic",
      provider: (compilation) => {
        return async () => {
          await genericAdapter(compilation, options);
        };
      },
    },
  ];

  export { greenwoodPluginAdapterGeneric };
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

> **Note**: Check our [Vercel adapter plugin](https://github.com/ProjectEvergreen/greenwood/tree/master/packages/plugin-adapter-vercel) for a more complete example.

## Context

Context plugins allow users to extend where Greenwood can look for certain files and folders, like [layouts and pages](/docs/pages/layouts/). This allows plugin authors to publish a full set of assets like HTML, CSS and images (a "theme pack") so that Greenwood users can simply "wrap up" their content in a nice custom layout and theme just by installing a package from npm! 💯

Similar in spirit to [**CSS Zen Garden**](http://www.csszengarden.com/)

> 🔎 For more information on developing and publishing a Theme Pack, check out [our guide on theme packs](/guides/tutorials/theme-packs/).

### API

At present, Greenwood allows for configuring the following locations as array of (absolute) paths

- Layouts directory - where additional custom page layouts can be found

> We plan to expand the scope of this as use cases are identified.

#### Layouts

By providing paths to directories of layouts, plugin authors can share complete pages, themes, and UI complete with JavaScript and CSS to Greenwood users, and all a user has to do (besides installing the plugin), is specify a layout filename in their frontmatter.

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet">

  ```md
  ---
  layout: acme-theme-blog-layout
  ---

  ## Welcome to my blog!
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

Your plugin might look like this:

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet" heading="my-context-plugin.js">

  ```js
  /*
  * For context, when your plugin is installed via npm or Yarn, import.meta.url will be /path/to/node_modules/<your-package-name>/
  *
  * You can then choose how to organize and publish your files.  In this case, we have published the layout under a _dist/_ folder, which was specified in the package.json `files` field.
  *
  * node_modules/
  *   acme-theme-pack/
  *     dist/
  *       layouts/
  *         acme-theme-blog-layout.html
  *     acme-theme-pack.js
  *     package.json
  */
  /** @type {import("@greenwood/cli").ContextPlugin} */
  export function myContextPlugin() {
    return {
      type: "context",
      name: "acme-theme-pack:context",
      provider: () => {
        return {
          layouts: [
            // when the plugin is installed import.meta.url will be /path/to/node_modules/<your-package>/
            new URL("./dist/layouts/", import.meta.url),
          ],
        };
      },
    };
  }
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

> Additionally, you can provide the default _app.html_ and _page.html_ layouts this way as well!

## Copy

The copy plugin allows users to copy files around as part of the Greenwood `build` command. For example, Greenwood uses this feature to copy all files in the user's [_/assets/_](/docs/resources/assets/) directory to final output directory automatically. You can use this plugin to copy single files, or entire directories.

### API

The copy plugin's provider returns an array of `from` and `to` pairs, where both values are instances of `URL`. These can reference individual files or entire directories.

Greenwood runs copy plugins in registration order and copies each plugin's files and directories in the order returned by its provider. If multiple copies target the same output file, Greenwood logs a warning and the last copy wins.

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet" heading="my-copy-plugin.js">

  ```js
  /** @type {import("@greenwood/cli").CopyPlugin} */
  export function myCopyPlugin() {
    return {
      type: "copy",
      name: "plugin-copy-some-files",
      provider: (compilation) => {
        const { context } = compilation;

        return [
          {
            // copy a file
            from: new URL("./robots.txt", context.userWorkspace),
            to: new URL("./robots.txt", context.outputDir),
          },
          {
            // copy a directory (notice the trailing /)
            from: new URL("./pdfs/", context.userWorkspace),
            to: new URL("./pdfs/", context.outputDir),
          },
        ];
      },
    };
  }
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

If you need to copy files from an installed package, use `getPackageRoot` with the appropriate resolution base. This example locates a dependency owned by the plugin using `import.meta.url`, then copies its assets to the output directory:

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet" heading="my-copy-plugin.js">

  ```js
  import { getPackageRoot } from "@greenwood/cli/src/lib/node-modules-utils.js";

  const greenwoodPluginPolyfills = () => {
    return [{
      type: "copy",
      name: "plugin-copy-polyfills",
      provider: async (compilation) => {
        const { outputDir } = compilation.context;
        const polyfillsRoot = getPackageRoot("@webcomponents/webcomponentsjs", import.meta.url);

        return [
          {
            from: new URL("./webcomponents-loader.js", polyfillsRoot),
            to: new URL("./webcomponents-loader.js", outputDir),
          },
          {
            from: new URL("./bundles/", polyfillsRoot),
            to: new URL("./bundles/", outputDir),
          },
        ];
      },
    }];
  };

  export { greenwoodPluginPolyfills }
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

## Renderer

Renderer plugins are the way to customize how Greenwood server renders (and prerenders) your project. By default, Greenwood supports using [**WCC** or (template) strings](/docs/pages/server-rendering/) to return static HTML for the content and layouts of your server side routes. For example, you can use [Lit's SSR capabilities](https://github.com/lit/lit/tree/main/packages/labs/ssr) to render your Lit Web Components on the server side instead. (but don't do that one specifically, we already have [a plugin](/docs/plugins/lit-ssr/) for Lit 😊)

> Note: Only **one** renderer plugin can be used at a time.

### API

This plugin expects to be given a path to a module that exports a function to execute the SSR content of a page by being given its HTML and related scripts. For local development Greenwood will run this in a `Worker` thread for live reloading, and use it standalone for production bundling and serving.

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet" heading="my-renderer-plugin.js">

  ```js
  /** @type {import("@greenwood/cli").RendererPlugin} */
  const greenwoodPluginMyCustomRenderer = () => {
    return {
      type: "renderer",
      name: "plugin-renderer-custom",
      provider: () => {
        return {
          executeModuleUrl: new URL("./execute-route-module.js", import.meta.url),
        };
      },
    };
  };

  export { greenwoodPluginMyCustomRenderer };
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

<!-- eslint-enable no-unused-vars -->

#### Options

This plugin type supports the following options:

- **executeModuleUrl** (recommended) - `URL` to the location of a file with the SSR rendering implementation
- **apiRouteWorkerUrl** (optional) - `URL` to the location of a file with the SSR rendering implementation for API Routes
- **customUrl** - `URL` to a file that has a `default export` of a function for handling the _prerendering_ lifecycle of a Greenwood build, and running the provided callback function. To be used instead of **executeModuleUrl** option.

> Renderers that use `customUrl` only run at build time. They don't support [prerendering during development](/docs/reference/configuration/#prerender), [dynamic routing](/docs/pages/server-rendering/#dynamic-routing), or [dynamic prerendering](/docs/pages/server-rendering/#dynamic-prerendering). If you need any of these features, please [open a discussion](https://github.com/ProjectEvergreen/greenwood/discussions).

### Examples

#### Execute Route Module

The recommended Greenwood API for executing server rendered code is in a function that is expected to implement any combination of [these APIs](/docs/pages/server-rendering/#api); `default export`, `getBody`, `getLayout`, and `getFrontmatter`. For efficient SSR, `contentOptions` are provided to signal to the implementation which content is being requested (one of frontmatter, body, or layout contents).

> You can follow the [WCC based default implementation for Greenwood](https://github.com/ProjectEvergreen/greenwood/blob/master/packages/cli/src/lib/execute-route-module.js) as a reference, or our [Lit SSR plugin](https://github.com/ProjectEvergreen/greenwood/blob/master/packages/plugin-renderer-lit/src/execute-route-module.js) for a more complete example.

#### API Route Worker

Like `executeModuleUrl`, the API Route Worker is an optional handler for providing an SSR context to support server rendering within API Routes, as demonstrated in the [_Full-Stack Web Components_ guide](/guides/tutorials/full-stack-web-components/). This a great option for providing ad-hoc server-rendered content with your existing custom element definitions to return fully-formed HTML as a response to API requests. If not present, API route handling will default to Greenwood's default implementation. This is needed because Greenwood's API Route handlers are context agnostic and so requires you to BYOB ("bring your own behavior").

> You can follow the [Greenwood's default implementation](https://github.com/ProjectEvergreen/greenwood/blob/master/packages/cli/src/lib/api-route-worker.js) as a reference, or our [Lit SSR plugin](https://github.com/ProjectEvergreen/greenwood/blob/master/packages/plugin-renderer-lit/src/api-route-worker.js) for a more complete example.

#### Custom Implementation

This option is useful for exerting full control over the rendering lifecycle, like running a headless browser. You can follow [Greenwood's implementation for Puppeteer](https://github.com/ProjectEvergreen/greenwood/blob/master/packages/plugin-renderer-puppeteer/src/puppeteer-handler.js) as a reference.

Custom renderers using `customUrl` are responsible for managing their own prerendering concurrency. Greenwood invokes the custom renderer once with the compilation and a callback, so the renderer must honor the [`concurrency` configuration option](/docs/reference/configuration/#concurrency) when processing pages.

Use the `runWithConcurrency` helper from _@greenwood/cli/src/lib/async-utils.js_, as the Puppeteer renderer does. It takes three arguments: the pages to process, the concurrency limit from `compilation.config.concurrency`, and an async function to render each page. Await `runWithConcurrency` and, within that function, await the provided callback with the rendered HTML. This keeps both rendering and callback processing within the configured limit.

In this example, `renderPage` represents your custom rendering logic.

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet" heading="my-renderer.js">

  ```js
  import { runWithConcurrency } from "@greenwood/cli/src/lib/async-utils.js";

  async function renderPage(page) {
    // Replace this placeholder with your rendering logic.
    return `<html><body><h1>${page.route}</h1></body></html>`;
  }

  export default async function (compilation, callback) {
    const { graph, config } = compilation;

    await runWithConcurrency(graph, config.concurrency, async (page) => {
      const html = await renderPage(page);

      await callback(page, html);
    });
  }
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

## Resource

Resource plugins allow for the manipulation and transformation of files served and bundled by Greenwood. Whether you need to support a file with a custom extension or transform the contents of a file from one type to the other, resource plugins provide the lifecycle hooks into Greenwood to enable these customizations. Examples from Greenwood's own plugin system include:

- Minifying and bundling CSS
- Compiling TypeScript into JavaScript
- Converting vanilla CSS into ESM
- Injecting site analytics or other third party snippets into your HTML

It uses standard Web APIs for facilitating these transformations such as [`URL`](https://developer.mozilla.org/en-US/docs/Web/API/URL), [`Request`](https://developer.mozilla.org/en-US/docs/Web/API/Request), and [`Response`](https://developer.mozilla.org/en-US/docs/Web/API/Response).

### API

A [resource "interface"](https://github.com/ProjectEvergreen/greenwood/tree/master/packages/cli/src/lib/resource-interface.js) has been provided by Greenwood that you can use to start building your own resource plugins with.

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet" heading="my-resource-plugin.js">

  ```js
  class ExampleResource {
    constructor(compilation, options = {}) {

      this.compilation = compilation; // Greenwood's compilation object
      this.options = options; // any optional configuration provided by the user of your plugin
      this.extensions = ["foo", "bar"]; // add custom extensions for file watching + live reload here, ex. ts for TypeScript
      this.servePage = `static|dynamic`; // optionally opt-in to Greenwood using the plugin's serve lifecycle for processing static pages ('static') or SSR pages and API routes ('dynamic')
    }

    // lifecycles go here
  }

  /** @type {import("@greenwood/cli").ResourcePlugin} */
  export function myExampleResourcePlugin(options = {}) {
    return {
      type: "resource",
      name: "my-example-resource-plugin",
      provider: (compilation) => new ExampleResource(compilation, options),
    };
  }
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

> Note: Using `servePage` with the **'dynamic'** setting requires enabling [custom imports](/docs/pages/server-rendering/#custom-imports).

### Lifecycles

A resource plugin in Greenwood has access to four lifecycles, in this order:

1. **resolve** - Where the resource is located, e.g. on disk
1. **serve** - What are the contents of a resource
1. **preIntercept** - transforming the response of a _served_ resource before Greenwood can **intercept** it
1. **intercept** - transforming the response of a _served_ resource
1. **optimize** - transforming the response of resource after **intercept** lifecycle has run (only runs at build time)

Each lifecycle also supports a corresponding predicate function, e.g. **shouldResolve** that should return a boolean of `true|false` if this plugin's lifecycle should be invoked for the given resource.

#### Resolve

When requesting a resource like a file, such as _/main.js_, Greenwood needs to know _where_ this resource is located. This is the first lifecycle that is run and takes in a `URL` and `Request` as parameters, and should return a `Request` object. Below is an example from [Greenwood's codebase](https://github.com/ProjectEvergreen/greenwood/blob/master/packages/cli/src/plugins/resource/plugin-user-workspace.js).

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet">

  ```js
  import fs from "node:fs";
  import { isPackageResourcePath } from "@greenwood/cli/src/lib/node-modules-utils.js";

  class UserWorkspaceResource {
    constructor(compilation) {
      this.compilation = compilation;
    }

    async shouldResolve(url) {
      const { pathname } = url;
      const { userWorkspace } = this.compilation.context;
      const hasExtension = !["", "/"].includes(pathname.split(".").pop());

      return (
        hasExtension &&
        !isPackageResourcePath(pathname) &&
        fs.existsSync(new URL(`.${pathname}`, userWorkspace))
      );
    }

    async resolve(url) {
      const { pathname } = url;
      const { userWorkspace } = this.compilation.context;
      const workspaceUrl = new URL(`.${pathname}`, userWorkspace);

      return new Request(workspaceUrl);
    }
  }

  export function myWorkspaceResourcePlugin(options = {}) {
    return {
      type: "resource",
      name: "my-workspace-resource-plugin",
      provider: (compilation) => new UserWorkspaceResource(compilation, options),
    };
  }
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

> For most cases, you will not need to use this lifecycle as by default Greenwood will first check if it can resolve a request to a file either in the current workspace or _/node_modules/_. If it finds a match, it will transform the request into a `file://` protocol with the full local path, otherwise the request will remain as the default of `http://`.

#### Serve

When requesting a file and after knowing where to resolve it, such as _/path/to/user-workspace/main/scripts/main.js_, Greenwood needs to return the contents of that resource so can be served to a browser or bundled appropriately. This is done by passing an instance of `URL` and `Request` and returning an instance of `Response`. For example, Greenwood uses this lifecycle extensively to serve all the standard web content types like HTML, JS, CSS, images, fonts, etc and also providing the appropriate `Content-Type` header.

If you are supporting _non standard_ file formats, like TypeScript (_.ts_) or JSX (_.jsx_), this is where you would want to handle providing the contents of this file transformed into something a browser could understand; like compiling the TypeScript to JavaScript. This lifecycle is the right place to evaluate a predicate based on a file's extension.

Below is an example from [Greenwood's codebase](https://github.com/ProjectEvergreen/greenwood/blob/master/packages/cli/src/plugins/resource/plugin-standard-javascript.js) for serving JavaScript files.

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet">

  ```js
  import fs from "node:fs";

  class StandardJavaScriptResource {
    async shouldServe(url) {
      return url.protocol === "file:" && url.pathname.split(".").pop() === "js";
    }

    async serve(url) {
      const body = await fs.promises.readFile(url, "utf-8");

      return new Response(body, {
        headers: {
          "Content-Type": "text/javascript",
        },
      });
    }
  }

  export function myJavaScriptResourcePlugin(options = {}) {
    return {
      type: "resource",
      name: "my-javascript-resource-plugin",
      provider: (compilation) => new StandardJavaScriptResource(compilation, options),
    };
  }
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

> If this was a TypeScript file, this would be the lifecycle where you would run `tsc`.

#### Pre Intercept

After the **serve** lifecycle comes the **preIntercept** lifecycle. This lifecycle is useful for transforming an already served resource before _Greenwood_ runs its own **intercept** lifecycles, since Greenwood assumes all content to be "web safe" by the intercept lifecycle. It takes as parameters an instance of `URL`, `Request`, and `Response`.

This lifecycle is useful for augmenting _standard_ web formats prior to Greenwood operating on them. A good example of this is wanting to run pre-processors like Babel, ESBuild, or PostCSS to "downlevel" non-standard syntax _into_ standard syntax before other plugins can operate on it.

Below is an example of Greenwood's [**PostCSS** plugin](/docs/plugins/postcss/) using **preIntercept** on CSS files.

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet">

  ```js
  import { normalizePathnameForWindows } from "@greenwood/cli/src/lib/resource-utils.js";
  import postcss from "postcss";

  async function getConfig() {
    // ...
  }

  class PostCssResource {
    constructor(compilation, options) {
      this.compilation = compilation;
      this.options = options;
      this.extensions = ["css"];
      this.contentType = "text/css";
    }

    async shouldPreIntercept(url) {
      return url.protocol === "file:" && url.pathname.split(".").pop() === this.extensions[0];
    }

    async preIntercept(url, request, response) {
      const config = await getConfig(this.compilation, this.options.extendConfig);
      const plugins = config.plugins || [];
      const body = await response.text();
      const css =
        plugins.length > 0
          ? (await postcss(plugins).process(body, { from: normalizePathnameForWindows(url) })).css
          : body;

      return new Response(css, { headers: { "Content-Type": this.contentType } });
    }
  }

  export function myPostCssResourcePlugin(options = {}) {
    return {
      type: "resource",
      name: "my-postcss-resource-plugin",
      provider: (compilation) => new PostCssResource(compilation, options),
    };
  }
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

#### Intercept

After the **preIntercept** lifecycle comes the **intercept** lifecycle. This lifecycle is useful for transforming already served resources and returning an instance of a `Response` with the new transformation. It takes in as parameters an instance of `URL`, `Request`, and `Response`.

This lifecycle is useful for augmenting _standard_ web formats, where Greenwood can handle resolving and serving the standard contents, allowing plugins to handle any one-off transformations.

A good example of this is [Greenwood's Import Text plugin](https://github.com/ProjectEvergreen/greenwood/blob/master/packages/plugin-import-text/src/index.js) which can take a standard web format like CSS, and convert it into a standard ES Module when a `?type=text` is added to any `import`, which would be useful for CSS-in-JS use cases, for example:

<!-- eslint-disable no-unused-vars -->

```js
import styles from "./hero.css?type=text";
```

<!-- eslint-enable -->

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet">

  ```js
  class ImportTextResource {
    async shouldIntercept(url) {
      const { protocol, searchParams } = url;
      const type = searchParams.get("type");

      return protocol === "file:" && type === "text";
    }

    async intercept(url, request, response) {
      const body = await response.text();
      const contents = `const text = \`${body.replace(/\r?\n|\r/g, " ").replace(/\\/g, "\\\\")}\`;\nexport default text;`;

      return new Response(contents, {
        headers: new Headers({
          "Content-Type": "text/javascript",
        }),
      });
    }
  }

  export function myTextImportResourcePlugin(options = {}) {
    return {
      type: "resource",
      name: "my-text-import-resource-plugin",
      provider: (compilation) => new ImportTextResource(compilation, options),
    };
  }
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

#### Optimize

This lifecycle is only run during a build (`greenwood build`) and after the **intercept** lifecycle, and as the name implies is a way to do any final production ready optimizations or transformations. It takes as parameters an instance of `URL` and `Response` and should return an instance of `Response`.

Below is an example from [Greenwood's codebase](https://github.com/ProjectEvergreen/greenwood/blob/master/packages/plugin-import-css/src/index.js) for minifying CSS. (The actual function for minifying has been omitted for brevity)

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet" heading="my-resource-plugin.js">

  ```js
  function bundleCss() {
    // ..
  }

  class StandardCssResource {
    async shouldOptimize(url, response) {
      const { protocol, pathname } = url;

      return (
        this.compilation.config.optimization !== "none" &&
        protocol === "file:" &&
        pathname.split(".").pop() === "css" &&
        response.headers.get("Content-Type").indexOf("text/css") >= 0
      );
    }

    async optimize(url, response) {
      const body = await response.text();
      const optimizedBody = bundleCss(body);

      return new Response(optimizedBody);
    }
  }

  export function myCssResourcePlugin(options = {}) {
    return {
      type: "resource",
      name: "my-css-resource-plugin",
      provider: (compilation) => new StandardCssResource(compilation, options),
    };
  }
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

> You can see [more in-depth examples of resource plugin](https://github.com/ProjectEvergreen/greenwood/tree/master/packages/cli/src/plugins/resource/) by reviewing the default plugins maintained in Greenwood's CLI package.

## Rollup

Though rare, there may be cases for tapping into the bundling process for Greenwood. If so, this plugin type allow users to tap into Greenwood's [**Rollup**](https://rollupjs.org/) configuration to provide any custom Rollup behaviors you may need.

Simply use the `provider` method to return an array of Rollup plugins:

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet" heading="my-rollup-plugin.js">

  ```js
  import bannerRollup from "rollup-plugin-banner";
  import fs from "node:fs";

  const packageJson = JSON.parse(fs.readFileSync("./package.json", "utf-8"));

  /** @type {import("@greenwood/cli").RollupPlugin} */
  export function myRollupPlugin() {
    const now = new Date().now();

    return {
      type: "rollup",
      name: "plugin-something-something",
      provider: () => [
        bannerRollup(`/* ${packageJson.name} v${packageJson.version} - built at ${now}. */`),
      ],
    };
  }
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

## Server

Server plugins allow developers to start and stop custom servers as part of the _development_ lifecycle of Greenwood.

These lifecycles provide the ability to do things like:

- Start a live reload server (like Greenwood does by default)
- Starting a GraphQL server
- Reverse proxy to help route external requests

### API

Although JavaScript is loosely typed, a [server "interface"](https://github.com/ProjectEvergreen/greenwood/tree/master/packages/cli/src/lib/server-interface.js) has been provided by Greenwood that you can use to start building your own server plugins. Effectively you just have to provide two methods:

- **start** - function to run to start your server
- **stop** - function to run to stop / teardown your server

They can be used in a _greenwood.config.js_ just like any other plugin type.

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet" heading="greenwood.config.js">

  ```javascript
  import { myServerPlugin } from "./my-server-plugin.js";

  export default {
    plugins: [myServerPlugin()],
  };
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

### Port Selection

Greenwood automatically selects an available port for its [development](/docs/reference/configuration/#dev-server) and [production](/docs/reference/configuration/#port) servers, as well as any other servers it manages, like the LiveReload server during development. Custom server plugins should handle port conflicts too, so multiple Greenwood projects can run at the same time.

Use Greenwood's [server utilities](https://github.com/ProjectEvergreen/greenwood/blob/master/packages/cli/src/lib/server-utils.js) from `@greenwood/cli/src/lib/server-utils.js` to try a preferred port and retry with the next higher port when it is already in use (`EADDRINUSE`):

- _**listenOnAvailablePort**_ - Starts an existing Node.js server, such as one created with `http.createServer()`, and resolves to the selected port once the server is listening.
- _**startServerOnAvailablePort**_ - Calls your asynchronous `startServer(port)` function and resolves to `{ port, server }`. Use this for libraries that create and start their own server. The callback should resolve with the started server when it is listening, and reject with the original error if startup fails.
- _**getAvailablePort**_ - Resolves to an available port by temporarily opening and closing a server. This does not reserve the port, so prefer one of the startup utilities when possible to avoid another process taking it before your server starts.

The utilities try ports in ascending order up to `65535`, retrying only for `EADDRINUSE`. Other errors are thrown immediately. Use the returned port in any URLs or client configuration instead of assuming the preferred port was available.

### Example

The following server plugin uses `listenOnAvailablePort` to start an HTTP server on port `3000`, or the next available port if it is already in use.

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet" heading="my-server-plugin.js">

  ```js
  import http from "node:http";
  import { listenOnAvailablePort } from "@greenwood/cli/src/lib/server-utils.js";

  class MyServer {
    async start() {
      const preferredPort = 3000;
      this.server = http.createServer((request, response) => {
        response.end("Hello from my server plugin!");
      });

      const port = await listenOnAvailablePort(this.server, preferredPort);

      if (port !== preferredPort) {
        console.warn(`Port ${preferredPort} is already in use, using ${port} instead.`);
      }

      console.info(`My server started at http://localhost:${port}`);
    }

    async stop() {
      await new Promise((resolve, reject) => {
        this.server.close((error) => {
          if (error) {
            reject(error);
          } else {
            resolve();
          }
        });
      });
    }
  }

  /** @type {import("@greenwood/cli").ServerPlugin} */
  export function myServerPlugin() {
    return {
      type: "server",
      name: "my-server-plugin",
      provider: () => new MyServer(),
    };
  }
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

## Source

The source plugin allows users to include external content as pages that will be statically generated just like if they were a markdown or HTML in your _pages/_ directory. This would be the primary API to include content from a headless CMS, database, the filesystem, SaaS provider (Notion, AirTables) or wherever else you keep it.

### API

This plugin supports providing an array of "page" objects that will be added as nodes in [the graph](/docs/content-as-data/).

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet" heading="my-source-plugin.js">

  ```js
  /** @type {import("@greenwood/cli").SourcePlugin} */
  export const customExternalSourcesPlugin = () => {
    return {
      type: "source",
      name: "source-plugin-myapi",
      provider: () => {
        return async function () {
          // this could just as easily come from an API, DB, Headless CMS, etc
          const artists = await fetch("http://www.myapi.com/...").then((resp) => resp.json());

          return artists.map((artist) => {
            const { bio, id, imageUrl, name } = artist;
            const route = `/artists/${name.toLowerCase().replace(/ /g, "-")}/`;

            return {
              title: name,
              body: `
                <h1>${name}</h1>
                <p>${bio}</p>
                <img src='${imageUrl}'/>
              `,
              route,
              id,
              label: name,
            };
          });
        };
      },
    };
  };
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

In the above example, you would have the following statically generated in the output directory:

```shell
public/
  artists/
    <name1>/index.html
    <name2>/index.html
    <nameN>/index.html
```

And accessible at the following routes in the browser:

- _/artists/&lt;name1&gt;/_
- _/artists/&lt;name2&gt;/_
- _/artists/&lt;nameN&gt;/_
