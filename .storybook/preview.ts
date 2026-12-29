import "../src/styles/theme.css";
import "./reset.css";
import { mswLoader } from "msw-storybook-addon/csf3";
import type { Preview } from "@storybook/web-components-vite";

const preview: Preview = {
  loaders: [mswLoader()],
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    a11y: {
      test: "error",
    },
  },
};

export default preview;
