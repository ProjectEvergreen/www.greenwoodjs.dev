---
layout: docs
order: 5
tocHeading: 2
---

# Appendix

## Types

In addition to [supporting TypeScript](/docs/resources/typescript/) out of the box, Greenwood also exports a number of useful types that you can use when authoring your configuration files, plugins, data clients, etc as TypeScript. You can find all available types for the CLI [here](https://github.com/ProjectEvergreen/greenwood/blob/master/packages/cli/src/types/index.d.ts) including types for configuration, content as data APIs, graph and compilation objects, plugins, and more. Each of Greenwood's plugin will also provide their own set of types within their package at _src/types/index.d.ts_.

For example, here is how to author a TypeScript based configuration file:

```ts
import type { Config } from "@greenwood/cli";

const config: Config = {
  prerender: true,
};

export default config;
```

Here's an example of authoring with Greenwood's Collection capability.

```ts
import { getContentByRoute } from "@greenwood/cli/src/data/client.js";
import type { Page } from "@greenwood/cli";

type BlogPost = Page & {
  data: {
    author: string;
  };
};

export default class BlogPostsList extends HTMLElement {
  async connectedCallback() {
    const posts: BlogPost[] = await getContentByRoute("/blog/");

    this.innerHTML = `
      <div>
        ${posts
          .reverse()
          .map((post) => {
            return `
              <li><a href="${post.route}">${post.title}</a><span>by: ${post.data.author}</span></li>
            `;
          })
          .join("")}
      </div>
    `;
  }
}

customElements.define("blog-posts-list", BlogPostsList);
```

## Build Output

Greenwood produces a consistent build output that typically mirrors the source directory as it persists all file naming, albeit with hashes included. For static content, this can be used by static hosting sites with no additional configuration, on serverless hosting with our adapters, or self-hosted.

The type of output you may see from Greenwood in the output directory, depending on what features you are using, includes:

- **Static HTML** - For static and markdown pages, or SSR pages using [`staticExport`](/docs/reference/configuration/#static-export) or [`getStaticPaths`](/docs/pages/server-rendering/#dynamic-prerendering)
- **Static Assets** - Images and fonts bundled from your CSS, or in the _assets/_ directory. This would also include JavaScript (`<script>`) and CSS (`<link>`) assets intended for the browser
- **SSR Page Chunk(s)** - Entry points for all dynamic pages
- **API Route Chunk(s)** - Entry points for all API routes

Taking this sample project layout:

```shell
src/
  api/
    greeting.js
    nested/
      endpoint.js
  pages/
    blog/
      first-post.js
      index.js
    index.js
```

The build output would look like this, with additional chunks being generated as needed based on any input files.

```shell
public/
  api/
    greeting.js
    nested-endpoint.js
  blog-first-post.route.js
  blog-first-post.chunk.[hash].js
  blog-index.route.js
  blog-index.route.chunk.[hash].js
  index.route.js
  index.route.chunk.[hash].js
```

## Compilation

In some of Greenwood's docs, like plugins and server rendering, Greenwood makes available its **compilation**, which is a representation of the internal build and configuration state:

```json
{
  "context": {},
  "config": {},
  "graph": []
}
```

### Configuration

This is the current configuration state of Greenwood, which is a merger of any settings in the project's _greenwood.config.js_ on top of Greenwood's [default configuration settings](/docs/reference/configuration/).

### Graph

The graph is an array of all pages in the project, as an array. You can see the [Pages Data](/docs/content-as-data/pages-data/) section under our [Content as Data docs](/docs/content-as-data/) for more information on the shape and usage options for this.

### Context

The context objects provides access to all the input and output directories Greenwood uses to build the site and resolve workspace files, _node_modules_, build output directories, and more. This is especially useful to [plugins](/docs/reference/plugins-api/) as they often involve processing and manipulating files.

Here are some of the most useful paths available on **context**, all of which are instances of [`URL`](https://developer.mozilla.org/en-US/docs/Web/API/URL):

- **projectDirectory**: Path to the root of the current project
- **pagesDir**: Path to the _pages/_ directory within the **userWorkspace**
- **outputDir**: Where Greenwood outputs the final static site
- **userWorkspace**: Path to the workspace directory (_src/_ by default)
- **apisDir**: Path to the APIs directory within the **pagesDir**

## DOM Emulation

By default, Greenwood handles server rendering with [**WCC (Web Components Compiler)**](https://github.com/ProjectEvergreen/wcc), which brings with it a minimal DOM Shim that emulates a minimal amount of DOM and Web APIs, most as no-ops for the benefit of making SSR and prerendering a bit more ergonomic for development.

It is fine-tuned for creating Light and Shadow DOM based custom elements. The full implementation can be seen [here](https://github.com/ProjectEvergreen/wcc/blob/master/src/dom-shim.js), with some key features being:

- `customElements.define`
- `attachShadow`
- `innerHTML`
- `[get|set|has]Attribute`
- `<template>` / DocumentFragment
- `addEventListener` (as a no-op)
- `CSSStyleSheet` (all methods act as no-ops on the server)
- TypeScript (type stripping)

While not all DOM APIs are supported, in general you can still use them and combine their usage with [optional chaining](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Optional_chaining) for a quick "no-op".

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet">

  ```js
  export default class HeroBanner extends HTMLElement {
    clickButton() {
      // ...
    }

    connectedCallback() {
      // ...

      this.shadowRoot.querySelectorAll?.("button").forEach((button) => {
        button.addEventListener("click", () => this.clickButton(button));
      });
    }
  }

  customElements.define("app-hero", HeroBanner);
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

> You can also customize the renderer using a plugin like our [Lit SSR renderer plugin](/docs/plugins/lit-ssr/) for Lit based projects, or [create your own renderer plugin](/docs/reference/plugins-api/#renderer).

### SSR Escape Hatch

If your component depends entirely on a live DOM, you can check for `globalThis.window` to skip the contents of `connectedCallback` during server-side rendering and prerendering. Keep browser-only setup inside this guard so it isn't executed when the module is imported on the server.

For components that can render initial HTML on the server, prefer [isomorphic code and feature detection](/docs/reference/rendering-strategies/#isomorphic-code) so only the browser-only enhancements are skipped.

This can be useful when components are very DOM heavy, like querying the DOM and setting up event handlers:

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet">

  ```js
  import sheet from "./copy-to-clipboard.css" with { type: "css" };

  export default class CopyToClipboard extends HTMLElement {
    connectedCallback() {
      if (!this.shadowRoot && typeof globalThis.window !== "undefined") {
        const template = globalThis.document.createElement("template");

        template.innerHTML = `
          <button id="icon" title="Copy to clipboard">Copy to clipboard</button>
        `;

        this.attachShadow({ mode: "open" });
        this.shadowRoot.appendChild(template.content.cloneNode(true));

        this.shadowRoot.adoptedStyleSheets = [sheet];

        this.shadowRoot.getElementById("icon")?.addEventListener("click", () => {
          const contents = this.getAttribute("content") ?? undefined;

          globalThis.navigator.clipboard?.writeText(contents);
          console.log("copying the following contents to your clipboard =>", contents);
        });
      }
    }
  }

  customElements.define("x-ctc", CopyToClipboard);
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

## Environment Variables

When a command is run through the Greenwood CLI, Greenwood will set an environment variable called `process.env.__GWD_COMMAND__` that will be the value of the command run.

It can be one of these three values:

- **develop**
- **build**
- **serve**
