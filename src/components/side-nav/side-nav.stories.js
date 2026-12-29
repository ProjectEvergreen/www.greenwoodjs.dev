import "./side-nav.js";
import { mockGraph } from "../../stories/mocks/graph.js";

const ROUTE = "/guides/";

const meta = {
  title: "Components/Side Nav",
  parameters: {
    msw: [mockGraph((page) => page.route.startsWith(ROUTE))],
  },
};

export default meta;

export const Primary = () => `
  <app-side-nav route="${ROUTE}" heading="Guides" current-route="/guides/getting-started/key-concepts/">
  </app-side-nav>
`;
