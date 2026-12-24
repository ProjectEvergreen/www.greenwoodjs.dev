---
title: Lit SSR
label: Lit SSR
layout: docs
order: 2
tocHeading: 2
---

# Lit SSR

A plugin for using [**Lit**'s SSR capabilities](https://github.com/lit/lit/tree/main/packages/labs/ssr) as a custom server-side renderer _instead_ of Greenwood's default renderer (WCC), which means **_you will need to use `LitElement` as your base class in all instances where you are pre-rendering or using SSR_**. This plugin also gives the ability to statically generate entire pages and layouts to output completely static sites (SSG). See the [plugin's README](https://github.com/ProjectEvergreen/greenwood/tree/master/packages/plugin-renderer-lit) for complete usage information and additional [usage caveats](https://github.com/ProjectEvergreen/greenwood/tree/master/packages/plugin-renderer-lit#caveats).

> You can see a complete hybrid project example in this [demonstration repo](https://github.com/thescientist13/greenwood-lit-ssr)

## Prerequisite

This packages depends on the Lit as a `peerDependency`. This means you must have Lit already installed in your project.

<!-- prettier-ignore-start -->
<app-ctc-block variant="runners">

  ```shell
  npm i lit
  ```

  ```shell
  yarn add lit
  ```

  ```shell
  pnpm add lit
  ```

  ```shell
  deno add npm:lit
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

## Installation

You can use your favorite JavaScript package manager to install this plugin.

<!-- prettier-ignore-start -->
<app-ctc-block variant="runners">

  ```shell
  npm i -D @greenwood/plugin-renderer-lit
  ```

  ```shell
  yarn add @greenwood/plugin-renderer-lit --dev
  ```

  ```shell
  pnpm add -D @greenwood/plugin-renderer-lit
  ```

  ```shell
  deno add --dev npm:@greenwood/plugin-renderer-lit
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

If your application imports Lit SSR packages directly, install those packages as dependencies too. For example, API routes that import `render` from `@lit-labs/ssr` and Lit's CSS hook from `@lit-labs/ssr-dom-shim/register-css-hook.js` need both packages.

<!-- prettier-ignore-start -->

<app-ctc-block variant="runners">

  ```shell
  npm i @lit-labs/ssr @lit-labs/ssr-dom-shim
  ```

  ```shell
  yarn add @lit-labs/ssr @lit-labs/ssr-dom-shim
  ```

  ```shell
  pnpm add @lit-labs/ssr @lit-labs/ssr-dom-shim
  ```

  ```shell
  deno add npm:@lit-labs/ssr npm:@lit-labs/ssr-dom-shim
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

Then add this plugin to your _greenwood.config.js_.

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet" heading="greenwood.config.js">

  ```js
  import { greenwoodPluginRendererLit } from "@greenwood/plugin-renderer-lit";

  export default {
    prerender: true, // execute browser JavaScript at build time
    plugins: [greenwoodPluginRendererLit()],
  };
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

## Usage

Now, you can author [SSR pages](/docs/pages/server-rendering/) using Lit, including prerendering of components included via `<script>` tags in your HTML.

This example uses a `default export` to expose a page level custom element with support for dynamic routing:

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet" heading="src/pages/products.js">

  ```js
  import { LitElement, html } from "lit";

  export default class ProductsPage extends LitElement {
    connectedCallback() {
      this.products = [{
        id: 1,
        name: "Product 1",
      }, {
        id: 2,
        name: "Product 2",
      }];
    }

    render() {
      const { products } = this;

      return html`
        <h1>Products Page</h1>
        <ul>
          ${products.map((product) => {
            const { id, name } = product;

            return html`<li>${id}) ${name}</li>`;
          })}
        </ul>
      `;
    }
  }
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

Or if you're using dynamic routing, map the incoming param to a `static` property:

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet" heading="src/pages/product/[id].js">

  ```js
  import { LitElement, html } from "lit";

  export default class ProductDetailsPage extends LitElement {
    static get properties() {
      return {
        id: { type: Number },
      };
    }

    render() {
      const { id } = this;

      return html`
        <h1>Product Details Page</h1>
        <p>Product ID: ${id}</p>
      `;
    }
  }
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

If you need to do `async` operations (as Lit does not support async `connectedCallback`), you will need to use Greenwood's `getBody` API instead:

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet" heading="src/pages/products.js">

  ```js
  import { html } from "lit";
  import { getProducts } from "../db/product.js";
  import "../components/card.js";

  export async function getBody() {
    const products = await getProducts();

    return html`
      ${products.map((product, idx) => {
        const { title, thumbnail } = product;

        return html` <app-card title="${idx + 1}) ${title}" thumbnail="${thumbnail}"></app-card> `;
      })}
    `;
  }
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

> To render Lit components on the server and in the browser, follow Lit's [guidance on `LitElement` lifecycle methods](https://github.com/lit/lit/tree/main/packages/labs/ssr#notes-and-limitations) and Greenwood's guide to [writing isomorphic code](/docs/reference/rendering-strategies/#isomorphic-code).

## Types

Types should automatically be inferred through this package's exports map, but can be referenced explicitly in both JavaScript (JSDoc) and TypeScript files if needed.

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet">

  ```js
  /** @type {import('@greenwood/plugin-renderer-lit').LitRendererPlugin} */
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet">

  ```ts
  import type { LitRendererPlugin } from '@greenwood/plugin-renderer-lit';
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

> If you're using Lit with TypeScript, you'll most likely be using [their decorators](https://lit.dev/docs/components/decorators/#compiler-output-considerations), If so, make sure to enable the [`useTsc` option](/docs/reference/configuration/#use-typescript-compiler) in your Greenwood configuration file.
