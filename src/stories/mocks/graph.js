import { http, HttpResponse } from "msw";
import pages from "./graph.json" with { type: "json" };

export function mockGraph(filter) {
  return http.get("http://localhost:1984/___graph.json", () =>
    HttpResponse.json(filter ? pages.filter(filter) : pages),
  );
}
