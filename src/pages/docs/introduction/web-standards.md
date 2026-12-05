---
layout: docs
order: 3
tocHeading: 2
---

# Web Standards

Throughout our docs we make heavy use of, and reference to, some of the following Web APIs, either indirectly or as part of the core surface area of Greenwood itself. This section is a general introduction to them with relevant links and resources.

## Import Attributes

Building upon ECMAScript Modules, Greenwood supports [Import Attributes](https://github.com/tc39/proposal-import-attributes) on the client and on [the server](/docs/pages/server-rendering/#custom-imports) seamlessly, supporting both CSS and JSON modules out of the box.

```js
// returns a Constructable StyleSheet
// https://developer.mozilla.org/en-US/docs/Web/API/CSSStyleSheet/CSSStyleSheet
import sheet from "./styles.css" with { type: "css" };

console.log({ sheet });
```

```js
// returns an object
import data from "./data.json" with { type: "json" };

console.log({ data });
```

> ⚠️ _Although Import Attributes are not baseline yet, Greenwood supports polyfilling them with a [configuration flag](/docs/reference/configuration/#polyfills)._

## Web Components

Web Components are a collection of standard Web APIs that can be mixed and matched to create your own encapsulated styles and behaviors:

- [**Custom Elements**](https://developer.mozilla.org/en-US/docs/Web/API/Web_components/Using_custom_elements) - Define your own custom HTML tags
- [**Shadow DOM**](https://developer.mozilla.org/en-US/docs/Web/API/Web_components/Using_shadow_DOM) - Encapsulation mechanism for custom elements
- [**&lt;template&gt;** tag](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/template) - Commonly used for initializing the HTML contents of a Shadow Root

A simple example putting it all together might look like this:

```js
import sheet from "./card.css" with { type: "css" };

// create a template element
// to be populated with dynamic HTML
const template = document.createElement("template");

export default class Card extends HTMLElement {
  connectedCallback() {
    // this block can be SSR'd and thus wont need to be re-run on the client
    if (!this.shadowRoot) {
      const thumbnail = this.getAttribute("thumbnail");
      const title = this.getAttribute("title");

      template.innerHTML = `
        <div class="card">
          <h3>${title}</h3>
          <img src="${thumbnail}" alt="${title}" loading="lazy" width="100%">
        </div>
      `;

      // attach our template to our Shadow root
      this.attachShadow({ mode: "open" });
      this.shadowRoot.appendChild(template.content.cloneNode(true));
    }

    // adopt our CSS Module Script
    this.shadowRoot.adoptedStyleSheets = [sheet];
  }
}

// defining the HTML tag that will invoke this definition
customElements.define("x-card", Card);
```

And would be used like this:

```html
<x-card title="My Title" thumbnail="/path/to/image.png"></x-card>
```

> Greenwood promotes Web Components not only as a great way to add sprinkles of JavaScript to an otherwise static site, but also for [static templating through prerendering](/docs/reference/rendering-strategies/#prerendering) with all the power and expressiveness of JavaScript as well as completely [full-stack web components](/guides/tutorials/full-stack-web-components/).

## Fetch (and Friends)

[**Fetch**](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API) is a web standard for making HTTP requests and is supported both on the client and the server. It also brings along "companion" APIs like [`Request`](https://developer.mozilla.org/en-US/docs/Web/API/Request), [`Response`](https://developer.mozilla.org/en-US/docs/Web/API/Response), and [`Headers`](https://developer.mozilla.org/en-US/docs/Web/API/Headers).

This suite of APIs is featured prominently in our API Route examples:

```js
// a standard request object is passed in
// and a standard response object should be returned
export async function handler(request) {
  console.log("endpoint visited", request.url);

  return new Response("...", {
    headers: new Headers({
      /* ... */
    }),
  });
}
```

## Import Maps

During local development, Greenwood serves all resources to your browser unbundled right off disk using [E-Tag caching headers](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/ETag). [**Import Maps**](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/script/type/importmap) allow bare specifiers for ESM compatible packages installed from npm to work natively in the browser. Greenwood walks the packages in the **dependencies** and **peerDependencies** fields of your _package.json_, along with their dependencies and peers, and builds up an import map to be injected into the `<head>` of your HTML automatically.

> Installed peer dependencies are resolved from the package that declares them. Your package manager is responsible for installing peers and Greenwood will report missing required peers and skips absent optional peers.
>
> If your application imports a peer directly, best practice is to make sure it is declared as a dependency of your project.

Each dependency is resolved from the package that declares it. Greenwood uses import map **scopes** when packages need different versions of the same dependency, so their browser imports respect those relationships too. This helps support monorepos and nested dependency layouts without requiring every package to be installed in a single top-level _node_modules_ directory.

In this example, `some-lib` uses its own copy of Lit. The `/~` URLs preserve the resolved file locations. The actual paths and scopes depend on your installation.

```html
<html>
  <head>
    <script type="importmap">
      {
        "imports": {
          "lit": "/~/my-project/node_modules/lit/index.js",
          "lit-html": "/~/my-project/node_modules/lit-html/lit-html.js",
          "lit-element": "/~/my-project/node_modules/lit-element/index.js",
          "some-lib": "/~/my-project/node_modules/some-lib/index.js",
          "...": "..."
        },
        "scopes": {
          "/~/my-project/node_modules/some-lib/": {
            "lit": "/~/my-project/node_modules/some-lib/node_modules/lit/index.js"
          }
        }
      }
    </script>
  </head>
  <body>
    <!-- ... -->
  </body>
</html>
```

Greenwood checks each package's [**exports**](https://nodejs.org/api/packages.html#package-entry-points) field for available entry points. When resolving [conditional exports](https://nodejs.org/api/packages.html#conditional-exports), Greenwood supports **browser**, **import**, **module-sync**, and **default** in the order they appear in the package's _package.json_.

If a package does not define **exports**, Greenwood checks **module**, then **main**, and finally looks for an _index.js_ file at the package root.

### Peer Dependencies

Greenwood also includes installed **peer dependencies** that are available to the packages that declare them. Your package manager controls whether these are installed automatically. If a required peer is missing, install a compatible version in your project. Optional peers can be absent. Greenwood generates mappings for installed packages but does not install dependencies for you.

### Import Aliases

During development, Greenwood also translates local project aliases from your project's **imports** field into browser import map entries. Production bundles resolve aliases through the bundler, while server-side code uses module resolution at runtime.

For example, a project with its source files in _src/_ can declare these aliases in its root _package.json_:

```json
{
  "type": "module",
  "imports": {
    "#/*": "./src/*",
    "#settings": "./src/settings.js"
  }
}
```

Your browser modules can then use those aliases:

```js
import "#/components/header.js";
import settings from "#settings";

console.log(settings);
```

Greenwood adds the following entries alongside the dependency mappings in your page's import map. Here, `/my-project/` represents the resolved project directory:

```html
<script type="importmap">
  {
    "imports": {
      "#/": "/~/my-project/src/",
      "#settings": "/~/my-project/src/settings.js"
    }
  }
</script>
```

> Conditional targets, package targets, arrays, and patterns that add or remove filename extensions are not translated and Greenwood reports a diagnostic in those situations. You can supply additional browser mappings yourself in HTML instead. Only aliases from the project's selected manifest are added, not private aliases declared by dependencies.

### Compatibility

Packages need a supported JavaScript entry point to receive an automatic browser import mapping. Locating a package's directory for assets is a separate operation and does not require such an entry point. Greenwood reports diagnostics when it cannot create a mapping or resolve a dependency.

For example:

- `WARNING: No supported entry point detected` can appear for type-only packages such as `@types/trusted-types`, or packages that primarily ship assets. Their files can still be referenced with the `/node_modules/` shortcut.
- `ERR_MODULE_NOT_FOUND` indicates that a dependency could not be resolved from the package that declares it.
- `ERR_PACKAGE_PATH_NOT_EXPORTED` can occur when resolving a module entry point that a package does not expose. A package that exports only subpaths should be imported through one of those exported subpaths. Package-root asset lookup does not require a root `"."` export.

---

When a package needs additional browser mappings, you can create an import map programmatically and use a [Resource plugin](/docs/reference/plugins-api/#resource) to add it to your page HTML.

The below example demonstrates adding supplemental custom import map entries for [**heroicons**](https://heroicons.com/) SVG icons.

```js
import { getPackageRoot, mergeImportMap } from "@greenwood/cli/src/lib/node-modules-utils.js";
import { fileUrlToResolvedPrefixPath } from "@greenwood/cli/src/lib/resource-utils.js";
import fs from "node:fs";

const PACKAGE_NAME = "heroicons";

let importMap;

function generateImportMap(parent) {
  if (!importMap) {
    const packageRoot = getPackageRoot(PACKAGE_NAME, parent);
    importMap = new Map();

    fs.globSync("**/*.svg", {
      cwd: packageRoot,
    }).forEach((file) => {
      const relativePath = file.replaceAll("\\", "/");
      const resolved = new URL(`./${relativePath}`, packageRoot);

      // add the query param for Import Text plugin support
      resolved.searchParams.set("type", "text");
      importMap.set(
        `${PACKAGE_NAME}/${relativePath}?type=text`,
        fileUrlToResolvedPrefixPath(resolved),
      );
    });
  }

  return Object.fromEntries(importMap);
}

class HeroiconsImportMap {
  constructor(compilation) {
    this.compilation = compilation;
  }

  async shouldIntercept(url, request) {
    const { protocol, pathname } = url;
    const hasMatchingPageRoute = this.compilation.graph.find((node) => node.route === pathname);

    return (
      process.env.__GWD_COMMAND__ === "develop" &&
      protocol.startsWith("http") &&
      hasMatchingPageRoute &&
      request.headers.get("Accept").indexOf("text/html") >= 0
    );
  }

  async intercept(url, request, response) {
    const body = await response.text();
    const newBody = mergeImportMap(
      body,
      { imports: generateImportMap(this.compilation.context.projectDirectory) },
      this.compilation.config.polyfills.importMaps,
    );

    return new Response(newBody);
  }
}

// make sure to include this into your Greenwood config file
export function heroiconsImportMapPlugin() {
  return {
    type: "resource",
    name: "heroicons-import-map-plugin",
    provider: (compilation) => new HeroiconsImportMap(compilation),
  };
}
```

This will now allow usage of bare specifiers from a client-side JavaScript file:

```js
import pauseSvg from "heroicons/24/solid/pause.svg?type=text";

console.log({ pauseSvg });
```

> If you have any issues or questions, please reach out in our [discussion on the topic](https://github.com/ProjectEvergreen/greenwood/discussions/1396).

## URL

The [`URL`](https://developer.mozilla.org/en-US/docs/Web/API/URL) constructor provides an elegant way for referencing [static assets](/docs/resources/assets/) on the client and on the server, and it works great when combined with [`URLSearchParams`](https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams) for easily interacting with search params in a request.

Below is an example used in an API Route handler:

```js
export async function handler(request) {
  const params = new URLSearchParams(request.url.slice(request.url.indexOf("?")));
  const name = params.has("name") ? params.get("name") : "World";
  const msg = `Hello, ${name}! `;

  return new Response(JSON.stringify({ msg }), {
    headers: new Headers({
      "Content-Type": "application/json",
    }),
  });
}
```

## FormData

[`FormData`](https://developer.mozilla.org/en-US/docs/Web/API/FormData) is a very useful Web API that works great both on the client and the server, when dealing with forms.

In the browser, it can be used to easily gather the inputs of a `<form>` tag for communicating with a backend API:

```html
<html>
  <head>
    <script>
      window.addEventListener("DOMContentLoaded", () => {
        window.document.querySelector("form").addEventListener("submit", async (e) => {
          e.preventDefault();

          // with FormData we can pass the whole <form> to the constructor
          // and send a URL Encoded request to the API backend
          const formData = new FormData(e.currentTarget);
          const term = formData.get("term");
          const response = await fetch("/api/search", {
            method: "POST",
            body: new URLSearchParams({ term }).toString(),
            headers: new Headers({
              "content-type": "application/x-www-form-urlencoded",
            }),
          });
          // ...
        });
      });
    </script>
  </head>

  <body>
    <h1>Search Page</h1>

    <form>
      <label for="term">
        <input type="search" name="term" placeholder="a product..." required />
      </label>
      <button type="submit">Search</button>
    </form>
  </body>
</html>
```

On the server, we can use the same API to collect the inputs from that form request:

<!-- eslint-disable no-unused-vars -->

```js
// src/pages/api/search.js
// we pull in WCC here to generate HTML fragments for us
import { getProductsBySearchTerm } from "../../db/client.js";

export async function handler(request) {
  // use the web standard FormData to get the incoming form submission
  const formData = await request.formData();
  const term = formData.has("term") ? formData.get("term") : "";
  const products = await getProductsBySearchTerm(term);

  // ...
}
```

<!-- eslint-enable -->
