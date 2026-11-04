---
layout: docs
order: 4
tocHeading: 2
---

# Rendering Strategies

Greenwood is very flexible in the types of rendering strategies you can use. Below is a brief overview of each of them and some general guidelines and recommendations.

As always, sometimes it makes sense to mix and match, so as with any generalized technology advice, [_**YMMV**_](https://en.wiktionary.org/wiki/your_mileage_may_vary).

## CSR

Client Side Rendering (CSR), like Single Page Applications (SPAs), generally favor client side fetches for data from the user's browser. Typically this is done by communication through API endpoints, which Greenwood [supports](/docs/pages/api-routes/). With this approach, your HTML will typically just be sent to the browser as an ["app shell"](https://developer.chrome.com/blog/app-shell) that loads in data by making Fetch calls and updating the UI with that data.

If you are building data or interaction heavy applications, or your data is very dynamic and / or does not benefit from SEO, then this approach would be a good choice. Start with an _index.html_ and off you go!

## SSG

Static Site Generation (SSG) is an approach characterized by building your pages and content ahead of time, typically deploying to just a CDN. If your project is very content heavy, but it doesn't change often, or you want to author in markdown, then this is a great choice. Static hosting like [**Netlify**](/guides/hosting/netlify/) or [**Vercel**](/guides/hosting/vercel/) just works out of the box with Greenwood, no additional configuration needed.

You can also use the [server rendering APIs](/docs/pages/server-rendering/) to author pages and generate them as static HTML at build time with [`staticExport`](/docs/reference/configuration/#static-export). This effectively makes an SSR page SSG.

If you are building a documentation site, portfolio, blog, or marketing pages, SSG is a great option.

## SSR

Server-Side Rendering (SSR) is a great choice when you might need to combine the needs of SEO with dynamic data that needs to be rendered out on each request, or your content is starting to change more frequently. You can self-host or Dockerize your own Greenwood server, or use one of our [adapters](/docs/plugins/#all-plugins) to deploy to a serverless provider. See our [hosting guides](/guides/hosting/) for supported deployment options.

If you are building an e-commerce shop or a catalog-like site, SSR would be a good choice.

## Prerendering

Prerendering allows Greenwood to render your Web Components on the server using WCC, Lit, or a custom renderer. When the [`prerender` configuration](/docs/reference/configuration/#prerender) is enabled, Greenwood renders your components during development and at build time.

You can combine prerendering with any of the rendering strategies above, making Web Components a powerful JavaScript-based templating system using the web standards you already know.

### Isomorphic Code

Components and scripts executed during prerendering should be **isomorphic**, meaning they can run in both the browser and on the server. This includes code in imported dependencies and at the top level of a module, as well as lifecycle methods like `connectedCallback`.

Use [`globalThis`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/globalThis) to reference globals instead of assuming `window` or `self` exists. **globalThis** provides access to the global object across environments, but does not make browser-only APIs available on the server. Use feature detection or optional chaining to skip browser-only enhancements when an API is unavailable:

<!-- prettier-ignore-start -->

<app-ctc-block variant="snippet">

  ```js
  globalThis.addEventListener?.("resize", () => {
    // Update the UI in response to browser resize events.
  });

  if (typeof globalThis.matchMedia === "function") {
    const prefersReducedMotion = globalThis.matchMedia("(prefers-reduced-motion: reduce)");

    // Only enable animations when the browser supports this API and motion is allowed.
    if (!prefersReducedMotion.matches) {
      // Set up animations here.
    }
  }
  ```

</app-ctc-block>

<!-- prettier-ignore-end -->

Greenwood provides [minimal DOM emulation](/docs/reference/appendix/#dom-emulation) for rendering initial HTML on the server. When adding interactivity in the browser, account for existing markup, such as an existing shadow root. For components that require a browser, see the [SSR escape hatch](/docs/reference/appendix/#ssr-escape-hatch) and for components that only produce HTML and CSS, use [static optimization](/docs/reference/configuration/#optimization) to omit their scripts at runtime in the browser.

> Browser-based custom renderers, such as the Puppeteer plugin, only support build-time pre-rendering.

### Static Optimization

For example, creating a list of blog posts for a blog landing page, based on all the content in your project's pages directory:

<!-- Prettier has a hard time indenting lists with code fences I guess... :/ -->
<!-- https://github.com/prettier/prettier/issues/3459 -->
<!-- prettier-ignore-start -->
1. Add the `prerender` config to _greenwood.config.js_

   <app-ctc-block variant="snippet" heading="greenwood.config.js">

   ```js
   export default {
     prerender: true,
   };
   ```

   </app-ctc-block>

1. Create a content fetching component

   <app-ctc-block variant="snippet">

   ```js
   import { getContentByRoute } from "@greenwood/cli/src/data/queries.js";

   export default class BlogPostsList extends HTMLElement {
     async connectedCallback() {
       const posts = await getContentByRoute("/blog/");

       this.innerHTML = `
         ${posts
           .map((post) => {
              return `
                <a href="${post.route}">
                  ${post.title}
                </a>
              `;
           })
           .join("")}
       `;
     }
   }

   customElements.define("blog-posts-list", BlogPostsList);
   ```

   </app-ctc-block>

1. Add it to your HTML page with the [**static** optimization attribute](/docs/reference/configuration/#optimization), as well as the custom element definition

   <app-ctc-block variant="snippet">

   ```html
   <!doctype html>
   <html>
     <head>
       <title>Blog</title>
       <script type="module" src="./components/blog-posts-list.js" data-gwd-opt="static"></script>
     </head>
     <body>
       <h1>All Blog Posts</h1>
       <blog-posts-list></blog-posts-list>
     </body>
   </html>
   ```

   </app-ctc-block>

<!-- prettier-ignore-end -->

Now you will have list of all your blog posts, automatically generated and formatted from your own content, kept up to date with every change. All with no runtime JavaScript!

> [Static optimization](/docs/reference/configuration/#optimization) controls whether scripts are delivered to the browser after prerendering. It does not change which scripts execute during prerendering or make otherwise incompatible code suitable for the server environment.

---

If you do retain a component's script for client-side behavior, its lifecycle callbacks can run again in the browser against the prerendered HTML. To avoid rendering the same content twice, check for existing rendered content before updating it, or use your renderer's hydration support, such as [Lit's](/docs/plugins/lit-ssr/).

### Prerendering SSR Pages

For SSR pages, [`prerender`](/docs/reference/configuration/#prerender) controls whether Greenwood runs browser JavaScript at build time. [`staticExport`](/docs/reference/configuration/#static-export) controls whether Greenwood generates the page content at build time or on each request.

| prerender | staticExport | Result for an SSR page                                                                                                           |
| --------- | ------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| false     | false        | Greenwood renders the page content on each request.                                                                              |
| true      | false        | Greenwood prerenders the application shell at build time and renders the page content on each request.                           |
| false     | true         | Greenwood generates static HTML at build time without running browser JavaScript.                                                |
| true      | true         | Greenwood generates static HTML at build time, including the rendered output of Web Components loaded by page or layout scripts. |

Pages that use [`getStaticPaths`](/docs/pages/server-rendering/#dynamic-prerendering) generate static HTML regardless of the `staticExport` setting.

> If you need more robust support for executing JavaScript at build time, you can consider using our [Puppeteer plugin](https://github.com/ProjectEvergreen/greenwood/tree/master/packages/plugin-renderer-puppeteer), or [create your own custom implementation](/docs/reference/plugins-api/#custom-implementation), say for using JSDOM instead.
