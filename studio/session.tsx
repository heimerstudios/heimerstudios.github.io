import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { ArrowUpRight, ArrowRight, Eye, EyeOff, LockKeyhole } from "lucide-react";
import { cloud, clearEditor, cloudRequest, renewMedia } from "./cloud";
import type { Workspace } from "./editor";
import "./session.css";

export function Session({ children }: { children: (workspace: Workspace) => ReactNode }) {
  const [workspace, show] = useState<Workspace | null>(null);
  const [progress, setProgress] = useState(true);
  const [message, report] = useState("");
  const [visible, reveal] = useState(false);
  const [epoch, refresh] = useState(0);
  useEffect(() => {
    let alive = true;
    const subscription = cloud.auth.onAuthStateChange((event, session) => {
      if (!alive) return;
      if (event === "SIGNED_OUT" || (event === "INITIAL_SESSION" && !session)) {
        clearEditor();
        show(null);
        setProgress(false);
      }
    }).data.subscription;
    const renew = setInterval(() => {
      if (!document.hidden)
        void renewMedia()
          .then(() => refresh((n) => n + 1))
          .catch(() => {});
    }, 3000000);
    const foreground = () => {
      if (!document.hidden)
        void renewMedia()
          .then(() => refresh((n) => n + 1))
          .catch(() => {});
    };
    document.addEventListener("visibilitychange", foreground);
    void cloud.auth
      .getSession()
      .then(async ({ data }) => {
        if (!alive || !data.session) return;
        try {
          const loaded = (await cloudRequest("workspace")) as Workspace;
          if (alive) show(loaded);
        } catch {
          if (alive) {
            report("Session unavailable. Please sign in again.");
            await cloud.auth.signOut({ scope: "local" });
          }
        } finally {
          if (alive) setProgress(false);
        }
      })
      .catch(() => {
        if (alive) setProgress(false);
      });
    return () => {
      alive = false;
      subscription.unsubscribe();
      clearInterval(renew);
      document.removeEventListener("visibilitychange", foreground);
    };
  }, []);
  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (progress) return;
    const form = event.currentTarget;
    const inputs = new FormData(form);
    const email = String(inputs.get("email")).trim();
    const password = String(inputs.get("password"));
    report("");
    setProgress(true);
    try {
      const { error } = await cloud.auth.signInWithPassword({ email, password });
      if (error) {
        report(
          error.status === 429
            ? "Too many attempts. Try again later."
            : "Could not sign in. Check your email and password.",
        );
        return;
      }
      form.reset();
      const data = (await cloudRequest("workspace")) as Workspace;
      show(data);
    } catch (e) {
      report(
        (e as Error)?.message?.includes("editor access")
          ? "This account does not have editor access."
          : "Unable to open the workspace. Check your connection and try again.",
      );
      await cloud.auth.signOut({ scope: "local" });
    } finally {
      setProgress(false);
    }
  }
  if (window.top !== window.self) return <p>Open the editor in its own tab.</p>;
  if (workspace) return <div data-refresh={epoch}>{children(workspace)}</div>;
  return (
    <div className="login">
      <header>
        <strong>HEIMER STUDIOS</strong>
        <a href="/">
          View website <ArrowUpRight />
        </a>
      </header>
      <main>
        <form onSubmit={login}>
          <div className="login-kicker">
            <LockKeyhole /> Studio admin
          </div>
          <h1>Sign in</h1>
          <label htmlFor="email">Studio email</label>
          <input
            id="email"
            type="email"
            name="email"
            autoComplete="username"
            autoCapitalize="none"
            required
            placeholder="name@example.com"
          />
          <label htmlFor="password">Password</label>
          <div className="login-secret">
            <input
              id="password"
              type={visible ? "text" : "password"}
              name="password"
              required
              autoComplete="current-password"
              placeholder="Enter your password"
            />
            <button
              type="button"
              aria-label={visible ? "Hide password" : "Show password"}
              onClick={() => reveal(!visible)}
            >
              {visible ? <EyeOff /> : <Eye />}
            </button>
          </div>
          {message && <p role="alert">{message}</p>}
          <button className="login-enter" disabled={progress}>
            {progress ? "Connecting…" : "Sign in"} <ArrowRight />
          </button>
        </form>
      </main>
      <footer>
        Heimer Studios <span>Private workspace</span>
      </footer>
    </div>
  );
}
