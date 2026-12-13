---
layout: docs
order: 4
tocHeading: 2
---

# Import Text

A plugin that allows usage of ESM syntax to load a file's contents as a string. Inspired by **webpack**'s [raw loader](https://v4.webpack.js.org/loaders/raw-loader/) and intended to align with the [TC39 Import Text proposal](https://github.com/tc39/proposal-import-text). See the [plugin's README](https://github.com/ProjectEvergreen/greenwood/tree/master/packages/plugin-import-text) for complete usage information.

## Installation

You can use your favorite JavaScript package manager to install this plugin:

<!-- prettier-ignore-start -->
<app-ctc-block variant="runners">

  ```shell
  npm i -D @greenwood/plugin-import-text
  ```

  ```shell
  yarn add @greenwood/plugin-import-text --dev
  ```

  ```shell
  pnpm add -D @greenwood/plugin-import-text
  ```

  ```shell
  deno add --dev npm:@greenwood/plugin-import-text
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

Then add this plugin to your _greenwood.config.js_:

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet" heading="greenwood.config.js">

  ```js
  import { greenwoodPluginImportText } from "@greenwood/plugin-import-text";

  export default {
    plugins: [greenwoodPluginImportText()],
  };
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

## Usage

This will then allow you to `import` any text file as a string.

This can be useful for inlining CSS:

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet">

  ```js
  import css from "../path/to/styles.css?type=text";

  const template = document.createElement("template");

  export default class Header extends HTMLElement {
    connectedCallback() {
      template.innerHTML = `
        <style>
          ${css}
        </style>
        <!-- HTML content goes here -->
      `;

      this.attachShadow({ mode: "open" });
      this.shadowRoot.appendChild(template.content.cloneNode(true));
    }
  }

  customElements.define("app-header", Header);
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

Or perfect for statically embedding SVGs into HTML:

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet">

  ```js
  import logo from "../images/logo.svg?type=text";

  export default class Header extends HTMLElement {
    connectedCallback() {
      this.innerHTML = `
        <header>
          <span>My Website</span>
          ${logo}
        </header>
      `;
    }
  }

  customElements.define("app-header", Header);
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

## Types

Types should automatically be inferred through this package's exports map, but can be referenced explicitly in both JavaScript (JSDoc) and TypeScript files if needed.

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet">

  ```js
  /** @type {import('@greenwood/plugin-import-text').ImportTextPlugin} */
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet">

  ```ts
  import type { ImportTextPlugin } from '@greenwood/plugin-import-text';
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

To support typing of text file imports, you can add this type definition to your project:

<app-ctc-block variant="snippet" heading="src/types.d.ts">

```ts
declare module "*?type=text" {
  const content: string;
  export default content;
}
```

</app-ctc-block>

<!-- prettier-ignore-end -->
