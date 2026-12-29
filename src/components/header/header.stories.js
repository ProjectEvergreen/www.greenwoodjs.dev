import "./header.js";
import { mockGraph } from "../../stories/mocks/graph.js";

const meta = {
  title: "Components/Header",
  parameters: {
    msw: [mockGraph((page) => page.data.collection === "nav")],
  },
};

export default meta;

export const Primary = () => `
  <app-header current-route="/guides/"></app-header>
`;
