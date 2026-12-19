import { useEffect, useState } from "react";
import HeimerStudios from "../components/HeimerStudios";
import { site } from "./catalog";
import { host, publishable, catalogFrom } from "./hosting";

export default function OnlinePortfolio() {
  const [content, setContent] = useState(site);
  useEffect(() => {
    let active = true;
    let task: AbortController | undefined;
    let last = "";
    const update = async () => {
      if (document.hidden || task) return;
      const controller = new AbortController();
      task = controller;
      const limit = setTimeout(() => controller.abort(), 10000);
      try {
        const response = await fetch(
          host + "/rest/v1/heimer_site?id=eq.1&select=content,published_at",
          {
            headers: { apikey: publishable },
            cache: "no-store",
            signal: controller.signal,
          },
        );
        if (!response.ok) return;
        const [row] = await response.json();
        if (active && row?.content && last !== row.published_at) {
          const next = catalogFrom(row.content);
          last = row.published_at;
          setContent(next);
        }
      } catch {
        /* Continue showing the last usable portfolio during an outage. */
      } finally {
        clearTimeout(limit);
        task = undefined;
      }
    };
    void update();
    document.addEventListener("visibilitychange", update);
    window.addEventListener("online", update);
    return () => {
      active = false;
      task?.abort();
      document.removeEventListener("visibilitychange", update);
      window.removeEventListener("online", update);
    };
  }, []);
  return <HeimerStudios catalog={content} />;
}
