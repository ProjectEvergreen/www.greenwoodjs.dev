import "./table-of-contents.js";
import { mockGraph } from "../../stories/mocks/graph.js";

const meta = {
  title: "Components/Table of Contents",
  parameters: {
    msw: [mockGraph()],
  },
};

export default meta;

export const Primary = () => `
  <app-toc route='/guides/getting-started/'></app-toc>
`;
