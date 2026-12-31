import { edgeClient } from "./client.ts";
import { authorize, handler } from "./handler.mjs";

Deno.serve(
  handler({
    owner(token: string) {
      return authorize(edgeClient(token), token);
    },
    storage() {
      return edgeClient().storage;
    },
  }),
);
