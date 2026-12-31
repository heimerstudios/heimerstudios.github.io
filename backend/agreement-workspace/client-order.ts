import { edgeClient } from "./client.ts";
import { load } from "./handler.mjs";
import { clientHandler } from "./client-handler.mjs";
import { CLIENT_API_URL } from "../../src/lib/client-config.ts";

Deno.serve(
  clientHandler({
    async read() {
      const storage = edgeClient().storage;
      const { data, error } = await storage.getBucket("heimer-agreements-v1");
      if (error || data?.public !== false) throw Error("Unavailable");
      return await load(storage.from("heimer-agreements-v1"));
    },
    async submit(order: Record<string, unknown>) {
      const result = await fetch(CLIENT_API_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(order),
        redirect: "follow",
        signal: AbortSignal.timeout(42000),
      });
      if (!result.ok) throw Error("Confirmation unavailable");
      return await result.json();
    },
  }),
);
