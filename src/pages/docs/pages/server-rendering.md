---
layout: docs
order: 2
tocHeading: 2
---

# Server Rendering

<!-- eslint-disable no-unused-vars -->

Greenwood provides a couple of mechanisms for server-side rendering, building on top of our [file-based routing](/docs/pages/) convention.

To create a dynamic server route, just create a JavaScript file in the _pages/_ directory, and that's it!

```shell
src/
  pages/
    users.js
```

The above would serve content in a browser at the path _/users/_.

## Usage

In your page file, Greenwood supports the following functions that you can `export` for providing server rendered content and frontmatter assist in producing the content for your pages.

- **default** (recommended): Use the custom elements API to render out your page content, aka **Web (Server) Components**. This rendering is only done server-side (and thus needs to be SSR compatible). To have client side imports, use the imports field in `getFrontmatter` or add them as `<script>` or `<link>` tags in a layout. _Using this option will take precedence over `getBody`_.
- **getBody**: Return a string of HTML for the contents of the page
- **getLayout**: Return a string of HTML to act as the [page's layout](/docs/pages/layouts/#pages)
- **getFrontmatter**: Provide an object of [frontmatter](/docs/content-as-data/frontmatter/) properties. Useful in conjunction with [content as data](/docs/content-as-data/), or otherwise setting static configuration / metadata through SSR.

<!-- eslint-disable no-unused-vars -->

```js
export default class MyPage extends HTMLElement {
  async connectedCallback() {
    this.innerHTML = "<!-- some HTML here -->";
  }
}

async function getBody(compilation, route) {
  return "<!-- some HTML here -->";
}

async function getLayout(compilation, route) {
  return "<!-- some HTML here -->";
}

async function getFrontmatter(compilation, route, label, id) {
  return {
    /* ... */
  };
}

export { getFrontmatter, getBody, getLayout };
```

> None of these options will ship any JavaScript to the client.

## API

### Web (Server) Components

Everyone else gets to use their component model for authoring pages, so why not Web Components!? When using `export default`, Greenwood supports providing a custom element as the export for your page content, which Greenwood refers to as **Web Server Components (WSCs)** and uses [**WCC**](https://github.com/ProjectEvergreen/wcc) as the default renderer.

This is the recommended pattern for SSR in Greenwood:

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet" heading="src/pages/user.js">

  ```js
  import "../components/card/card.js"; // <x-card></x-card>

  export default class UsersPage extends HTMLElement {
    async connectedCallback() {
      const users = await fetch("https://www.example.com/api/users").then((resp) => resp.json());
      const html = users
        .map((user) => {
          const { name, imageUrl } = user;
          return `
            <x-card>
              <h2 slot="title">${name}</h2>
              <img slot="image" src="${imageUrl}" alt="${name}"/>
            </x-card>
          `;
        })
        .join("");

      this.innerHTML = `
        <body>
          <h1>Friends List</h1>
          ${html}
        </body>
      `;
    }
  }
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

A couple of notes:

- WSCs run only on the server, thus you have full access to any APIs of the runtime, with the ability to perform one time `async` operations for [data loading](/docs/pages/server-rendering/#request-data) in `connectedCallback`.
- Keep in mind that for these "page" components, you will likely want to _avoid_ rendering into a shadow root, as then your content and styles will be encapsulated.

> You can also author [dynamic layouts](/docs/pages/layouts/#server-rendering) in this way as well!

### Body

To return just the body of the page, you can use the `getBody` API. You will get access to the [compilation](/docs/reference/appendix/#compilation), page specific data, and the incoming request.

In this example, we return a list of users from an API as HTML:

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet" heading="src/pages/my-page.js">

  ```js
  export async function getBody(/* compilation, page, request */) {
    const users = await fetch("http://www.example.com/api/users").then((resp) => resp.json());
    const timestamp = new Date().getTime();
    const usersListItems = users.map((user) => {
      const { name, imageUrl } = user;

      return `
        <tr>
          <td>${name}</td>
          <td><img src="${imageUrl}"/></td>
        </tr>
      `;
    });

    return `
      <body>
        <h1>Hello from the server rendered users page! 👋</h1>
        <table>
          <tr>
            <th>Name</th>
            <th>Image</th>
          </tr>
          ${usersListItems.join("")}
        </table>
        <h6>Last Updated: ${timestamp}</h6>
      </body>
    `;
  }
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

### Layouts

Although global [layouts](/docs/pages/layouts/) exist, you can provide a `getLayout` function on a per page basis to override or set the layout for the given page.

You can pull in data from Greenwood's [compilation](/docs/reference/appendix/#compilation) object as well as the specific route:

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet" heading="src/pages/my-page.js">

  ```js
  export async function getLayout(compilation, route) {
    return `
      <html>
        <head>
          <style>
            * {
              color: blue;
            }

            h1 {
              width: 50%;
              margin: 0 auto;
              text-align: center;
              color: red;
            }
          </style>
        </head>
        <body>
          <h1>This heading was rendered server side for route ${route}!</h1>
          <output for="content"></output>
        </body>
      </html>
    `;
  }
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

> ⚠ This function is _only run once at build time_. Dynamic "runtime" layouts are [planned](https://github.com/ProjectEvergreen/greenwood/issues/1248).

### Frontmatter

Any Greenwood [supported frontmatter](/docs/content-as-data/frontmatter/) can be returned here, including the [collection key](/docs/content-as-data/collections/). _This is only run once when the server is started_ to populate pages metadata, which is helpful if you want your dynamic route to show up in a collection with other static pages. You can even define a `layout` and reuse all your existing [layouts](/docs/pages/layouts/), even for server routes!

You can also return the page-level [`prerender`](#prerender) and [`staticExport`](#static-export) options.

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet" heading="src/pages/my-page.js">

  ```js
  export async function getFrontmatter(compilation, route) {
    return {
      layout: "user",
      collection: "header",
      title: `The ${route} page`,
      imports: [
        "/components/user.js",
        "/components/otherItem.js type=module"
      ],
      // any custom data
      data: {
        order: 1,
      },
    };
  }
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

> For defining custom dynamic based metadata, like for `<meta>` tags, use `getLayout` and define those tags right in your HTML.

## Dynamic Routing

Greenwood supports dynamic routing for SSR pages, allowing a single file to serve multiple routes. This is achieved by wrapping the file name in brackets, e.g. `[slug].js`, with the value available in the params object of the constructor props passed in.

The below example would serve all routes matching `/blog/<slug>/`:

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet" heading="src/pages/blog/[slug].js">

  ```js
  import { getPostBySlug } from '../../services/posts.js';

  export default class BlogPostPage extends HTMLElement {
    #slug;

    constructor({ params }) {
      super();
      this.#slug = params.slug;
    }

    async connectedCallback() {
      const post = await getPostBySlug(this.#slug);

      this.innerHTML = `
        <body>
          <h1>${post.title}</h1>
          <p>${post.content}</p>
        </body>
      `;
    }
  }
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

## Dynamic Prerendering

Building on top of Dynamic Routing, you can opt to generate all your dynamic routes as static HTML instead, using `getStaticPaths` and optionally `getStaticParams`. For `getStaticPaths`, an array of objects must be returned with at least one property matching the value inside the brackets. `getStaticParams` can be used to augment the properties within the params object passed in via constructor props.

Routes using `getStaticPaths` emit static HTML regardless of the `staticExport` setting. To also execute browser JavaScript included in these pages and their layouts at build time, enable [`prerender`](#prerender).

See the following example, which will generate N number of static HTML files for each item returned by `getStaticPaths`:

- _/product/1/index.html_
- _/product/2/index.html_
- _/product/3/index.html_
- etc

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet" heading="src/pages/product/[id].js">

  ```js
  import { getProducts } from '../../services/products.js'

  export async function getStaticPaths() {
    const products = await getProducts();

    return products.map((product) => {
      return {
        // return as many other params as you want
        params: {
          id: product.id,
          name: product.name,
        },
      };
    });
  }

  export async function getStaticParams({ params }) {
    const products = await getProducts();
    const product = products.find((product) => product.id === params.id);

    return { product };
  }

  // you also use getBody if you prefer
  export default class ProductDetailsPage extends HTMLElement {
    #product;

    constructor({ params }) {
      super();
      this.#product = params.product;
    }

    connectedCallback() {
      this.innerHTML = `
        <body>
          <h2>${this.#product.name}</h2>
          <p>${this.#product.description}</p>
        </body>
      `;
    }
  }
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

If using TypeScript, Greenwood provides helpers for inferring the types of `getStaticPaths` and `getStaticParams`:

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet" heading="src/pages/blog/[slug].ts">

  ```ts
  import { getBlogPosts, getBlogPostBySlug } from "../../services/posts.ts";
  import type { BlogPost } from "../../services/posts.ts";
  import type {
    GetStaticPaths,
    GetStaticParams,
    InferGetStaticParamsType,
    InferGetStaticPropsType,
  } from "@greenwood/cli";

  type Params = InferGetStaticParamsType<typeof getStaticPaths>;
  type Props = InferGetStaticPropsType<typeof getStaticParams>;

  export const getStaticPaths = async function () {
    const posts = await getBlogPosts();

    return posts.map((post) => {
      return {
        params: {
          slug: post.slug,
        },
      };
    });
  } satisfies GetStaticPaths;

  export const getStaticParams = async function ({ params }: { params: Params }) {
    const post = await getBlogPostBySlug(params.slug);

    return { post };
  } satisfies GetStaticParams;

  export default class BlogPostPage extends HTMLElement {
    #post: BlogPost;

    constructor({ params }: { params: Props }) {
      super();
      this.#post = params.post;
    }

    connectedCallback() {
      this.innerHTML = `
        <body>
          <h2>${this.#post.title}</h2>
          <p>${this.#post.content}</p>
        </body>
      `;
    }
  }
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

> Dynamic route parameters preserve their original values, including spaces, non-ASCII characters, and literal `%` signs. For example, `params: { slug: "café" }` generates _/blog/café/index.html_ on disk, and your page receives `café` as the parameter value. The corresponding URL may appear as `/blog/caf%C3%A9/` in the browser.

## Options

### Prerender

To execute browser JavaScript included in an SSR page's application shell at build time, such as header or footer Web Components loaded through `<script>` tags, export **prerender** set to `true`.

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet">

  ```js
  export const prerender = true;
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

You can also return `prerender` from `getFrontmatter`. Use `false` to opt a page out when the [prerender configuration](/docs/reference/configuration/#prerender) is enabled for your project.

### Static Export

To export a single SSR route as static HTML with no request-time handling, export **staticExport** set to `true`.

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet" heading="src/pages/artists.js">

  ```js
  export const staticExport = true;

  export function getBody() {
    return "<h1>Artists</h1>";
  }
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

This emits _public/artists/index.html_ and works with standard static hosting. The page content is generated during the build, so changes to its data require a rebuild.

Alternatively, return the option from `getFrontmatter`. For example, if [static export is enabled for your project](/docs/reference/configuration/#static-export), you can keep one route dynamic:

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet" heading="src/pages/account.js">

  ```js
  export function getFrontmatter() {
    return {
      staticExport: false,
      prerender: true,
    };
  }

  export function getBody() {
    return `<h1>Account</h1><p>Rendered at ${new Date().toISOString()}</p>`;
  }
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

> For both **prerender** and **staticExport**, an explicit page export takes precedence over **getFrontmatter**, which takes precedence over the project configuration. Enable both if you want static HTML that also includes the rendered output of those scripts.

### Isolation Mode

To execute an SSR page in its own isolated rendering context, you can export an **isolation** option from your page, set to `true`.

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet">

  ```js
  export const isolation = true;
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

> For more information and how you can enable this for all pages, please see the [isolation configuration](/docs/reference/configuration/#isolation-mode) docs.

## Request Data

For request handling, Greenwood will pass a native `Request` object and a Greenwood [compilation](/docs/reference/appendix/#compilation) as "constructor props" to your Web Server Component's `constructor` function, or as the third parameter to the other SSR APIs. For async work, use an `async connectedCallback`.

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet" heading="src/pages/post.js">

  ```js
  export default class PostPage extends HTMLElement {
    // compilation also available
    constructor({ request }) { 
      super();

      const params = new URLSearchParams(request.url.slice(request.url.indexOf("?")));
      this.postId = params.get("id");
    }

    async connectedCallback() {
      const { postId } = this;
      const post = await fetch(`https://jsonplaceholder.typicode.com/posts/${postId}`).then((resp) =>
        resp.json(),
      );
      const { id, title, body } = post;

      this.innerHTML = `
        <h1>Fetched Post ID: ${id}</h1>
        <h2>${title}</h2>
        <p>${body}</p>
      `;
    }
  }
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

## Custom Imports

To use custom imports (non JavaScript resources) on the server side for prerendering or SSR use cases, preload Greenwood's runtime-specific registration module with `--import`. NodeJS and experimental Deno support use different registration modules.

### NodeJS

Invoke Greenwood using **NodeJS** and pass the [`--import` flag](https://nodejs.org/api/module.html#enabling) along with Greenwood's register function. Use a [supported NodeJS version](/docs/introduction/setup/).

<!-- prettier-ignore-start -->

<app-ctc-block variant="shell" paste-contents="node --import @greenwood/cli/register ./node_modules/@greenwood/cli/src/bin.js <command>">

  ```shell
  $ node --import @greenwood/cli/register ./node_modules/@greenwood/cli/src/bin.js <command>
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

Or most commonly as an npm script in your _package.json_

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet" heading="package.json">

  ```json
  {
    "scripts": {
      "build": "node --import @greenwood/cli/register ./node_modules/@greenwood/cli/src/bin.js build"
    }
  }
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

Alternatively, you can pass `--import` as a `NODE_OPTION`, which doesn't require having to specify the full path to the Greenwood CLI in your _node_modules_.

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet" heading="package.json">

  ```json
  {
    "scripts": {
      "build": "NODE_OPTIONS='--import @greenwood/cli/register' greenwood build"
    }
  }
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

Now any custom resource plugins will operate on the server side, enabling compatibility with non-JavaScript resources not supported by NodeJS, like CSS Module Scripts.

```js
import sheet from "./styles.css" with { type: "css" };

console.log({ sheet });
```

### Deno

After following the [Deno setup instructions](/docs/introduction/setup/#deno-experimental), use `npm:@greenwood/cli/register/deno` to enable custom imports. For example, to build:

<!-- prettier-ignore-start -->

<app-ctc-block variant="shell" paste-contents="deno run --allow-read --allow-sys --allow-env --allow-write --import npm:@greenwood/cli/register/deno npm:@greenwood/cli build">

  ```shell
  $ deno run --allow-read --allow-sys --allow-env --allow-write --import npm:@greenwood/cli/register/deno npm:@greenwood/cli build
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

Or update your _package.json_ scripts to enable custom imports:

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet" heading="package.json">

  ```json
  {
    "scripts": {
      "dev": "deno run --allow-read --allow-sys --allow-env --allow-write --allow-net --deny-ffi --import npm:@greenwood/cli/register/deno npm:@greenwood/cli develop",
      "build": "deno run --allow-read --allow-sys --allow-env --allow-write --import npm:@greenwood/cli/register/deno npm:@greenwood/cli build",
      "serve": "deno run --allow-read --allow-sys --allow-env --allow-write --allow-net --import npm:@greenwood/cli/register/deno npm:@greenwood/cli serve"
    }
  }
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->
