import "./blog-posts-list.js";
import { mockGraph } from "../../stories/mocks/graph.js";

const ROUTE = "/blog/";

const meta = {
  title: "Components/Blog Posts List",
  parameters: {
    msw: [mockGraph((page) => page.route.startsWith(ROUTE))],
  },
};

export default meta;

export const Primary = () => "<app-blog-posts-list></app-blog-posts-list>";
