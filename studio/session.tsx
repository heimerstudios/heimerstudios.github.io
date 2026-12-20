import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { ArrowUpRight, ArrowRight, Eye, EyeOff, LockKeyhole } from "lucide-react";
import {
  cloud,
  recovery,
  validateRecoveryOwner,
  clearEditor,
  cloudRequest,
  renewMedia,
} from "./cloud";
import type { Workspace } from "./editor";
import "./session.css";

type Mode = "login" | "request" | "sent" | "change";
const pending = "heimer-studio-recovery";
const emailPending = "heimer-studio-email-reset";
const nextSend = "heimer-studio-next-reset";
function secondsLeft() {
  try {
    const seconds = Math.ceil((Number(localStorage.getItem(nextSend)) - Date.now()) / 1000);
    return seconds > 0 && seconds <= 3600 ? seconds : 0;
  } catch {
    return 0;
  }
}
const callback = "https://heimerstudios.github.io/admin/";
const expired =
  "This link expired or was already used. If the new password form is open in another tab, use it there. Otherwise request one fresh link.";
const offline = "Could not reach the studio. Check your connection and try again.";

function errorText(error: import("@supabase/supabase-js").AuthError) {
  if (error.status === 429 || error.code === "over_email_send_rate_limit")
    return "Too many requests. Check your latest email before trying again.";
  if (error.code === "invalid_credentials")
    return "Studio email or password did not match. Use Forgot password to set a new admin password.";
  if (error.code === "email_not_confirmed") return "Please verify your email before signing in.";
  if (error.code === "weak_password") return "Choose a longer, stronger password.";
  if (error.code === "same_password") return "Choose a different password.";
  if (error.code === "otp_expired" || error.code === "session_not_found") return expired;
  if (error.status === 0 || error.name === "AuthRetryableFetchError") return offline;
  return "Could not complete this request. Please try again later.";
}

export function Session({ children }: { children: (workspace: Workspace) => ReactNode }) {
  const [workspace, show] = useState<Workspace | null>(null);
  const [progress, setProgress] = useState(true);
  const [message, report] = useState("");
  const [visible, reveal] = useState(false);
  const [epoch, refresh] = useState(0);
  const [mode, view] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [notice, inform] = useState("");
  const [useEmailSession, setEmailSession] = useState(false);
  const [remaining, setRemaining] = useState(secondsLeft);
  const changingClient = useEmailSession ? recovery : cloud;
  const activeKey = useEmailSession ? emailPending : pending;
  const waiting = remaining > 0;
  function cooldown(seconds: number) {
    try {
      localStorage.setItem(nextSend, String(Date.now() + seconds * 1000));
    } catch {
      /* Browser storage can be disabled */
    }
    setRemaining(seconds);
  }
  useEffect(() => {
    const refresh = () => setRemaining(secondsLeft());
    window.addEventListener("storage", refresh);
    const timer = waiting
      ? setInterval(() => setRemaining((t) => Math.max(0, t - 1)), 1000)
      : undefined;
    return () => {
      clearInterval(timer);
      window.removeEventListener("storage", refresh);
    };
  }, [waiting]);
  function go(next: Mode) {
    view(next);
    reveal(false);
    report("");
    inform("");
  }
  useEffect(() => {
    let alive = true;
    if (window.top !== window.self) return;
    const subscription = cloud.auth.onAuthStateChange((event) => {
      if (!alive) return;
      if (event === "SIGNED_OUT") {
        sessionStorage.removeItem(pending);
        clearEditor();
        show(null);
        view("login");
        reveal(false);
      }
    }).data.subscription;
    const foreground = () => {
      if (!document.hidden)
        void renewMedia()
          .then(() => {
            if (alive) refresh((n) => n + 1);
          })
          .catch(() => {});
    };
    const renew = setInterval(foreground, 3000000);
    document.addEventListener("visibilitychange", foreground);
    async function start() {
      const query = new URLSearchParams(location.search);
      const hash = new URLSearchParams(location.hash.slice(1));
      const code = query.get("code");
      const bad =
        query.has("error") ||
        hash.has("error") ||
        query.has("error_code") ||
        hash.has("error_code");
      const fragment = hash.has("access_token") || hash.has("refresh_token");
      if (code || bad || fragment) history.replaceState(null, "", location.pathname);
      // New recovery links arrive as a fragment. Clean the address bar before
      // any network operation, then let Supabase verify the session and role.
      if (fragment && !bad) {
        const access_token = hash.get("access_token");
        const refresh_token = hash.get("refresh_token");
        if (hash.get("type") !== "recovery" || !access_token || !refresh_token || code) {
          view("request");
          report("Invalid recovery link. Request a fresh link below.");
          return;
        }
        const { data, error } = await recovery.auth.setSession({ access_token, refresh_token });
        if (!alive) return;
        if (error || !data.session) {
          view("request");
          report(error?.status === 0 ? offline : expired);
          return;
        }
        if (!(await validateRecoveryOwner())) {
          await recovery.auth.signOut({ scope: "local" });
          view("request");
          report("This account does not have editor access.");
          return;
        }
        sessionStorage.setItem(emailPending, data.session.user.id);
        setEmailSession(true);
        view("change");
        return;
      }
      const inProgress = sessionStorage.getItem(emailPending);
      if (inProgress) {
        const { data } = await recovery.auth.getSession();
        if (data.session?.user.id === inProgress && (await validateRecoveryOwner())) {
          setEmailSession(true);
          view("change");
          return;
        }
        sessionStorage.removeItem(emailPending);
      }
      if (bad) {
        view("request");
        report(expired);
        return;
      }
      if (code) {
        const flowId = query.get("sb_flow_id");
        const { data, error } = await cloud.auth.exchangeCodeForSession(
          code,
          flowId ? { flowId } : undefined,
        );
        if (!alive) return;
        if (error || !data.session) {
          view("request");
          report(
            error?.code === "pkce_code_verifier_not_found"
              ? "That older link requires the same browser. Request a new link below."
              : expired,
          );
          return;
        }
        sessionStorage.setItem(pending, data.session.user.id);
        view("change");
        return;
      }
      const { data, error } = await cloud.auth.getSession();
      if (!alive || error || !data.session) return;
      if (sessionStorage.getItem(pending) === data.session.user.id) {
        view("change");
        return;
      }
      const loaded = (await cloudRequest("workspace")) as Workspace;
      if (alive) show(loaded);
    }
    void start()
      .catch(() => {
        if (alive) report("Session unavailable. Please sign in again.");
      })
      .finally(() => {
        if (alive) setProgress(false);
      });
    return () => {
      alive = false;
      subscription.unsubscribe();
      clearInterval(renew);
      document.removeEventListener("visibilitychange", foreground);
    };
  }, []);
  async function back() {
    if (mode === "change") {
      setProgress(true);
      try {
        const { error } = await changingClient.auth.signOut({ scope: "local" });
        if (error) {
          report(errorText(error));
          return;
        }
        sessionStorage.removeItem(activeKey);
        setEmailSession(false);
      } catch {
        report(offline);
        return;
      } finally {
        setProgress(false);
      }
    }
    go("login");
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (progress || mode === "sent") return;
    const form = event.currentTarget;
    const inputs = new FormData(form);
    const address = String(inputs.get("email") ?? "")
      .trim()
      .toLowerCase();
    const password = String(inputs.get("password") ?? "");
    report("");
    inform("");
    setProgress(true);
    try {
      if (mode === "request") {
        if (remaining > 0 || secondsLeft() > 0) return;
        const { error } = await recovery.auth.resetPasswordForEmail(address, {
          redirectTo: callback,
        });
        if (error?.status === 429 || error?.code === "over_email_send_rate_limit") {
          const seconds = Number(error.message?.match(/after (\d+) seconds?/i)?.[1]);
          cooldown(Number.isInteger(seconds) && seconds > 0 && seconds < 60 ? seconds + 1 : 60);
          report(
            seconds
              ? "A reset was requested recently. Check your inbox before requesting another."
              : "The email service has reached its sending limit. No new email was sent. Check your latest email or wait up to an hour before retrying.",
          );
          return;
        }
        if (error) {
          report(errorText(error));
          return;
        }
        cooldown(60);
        setEmail(address);
        go("sent");
        return;
      }
      if (mode === "change") {
        if (password !== inputs.get("confirm")) {
          report("The passwords do not match.");
          return;
        }
        const { data } = await changingClient.auth.getSession();
        if (!data.session || sessionStorage.getItem(activeKey) !== data.session.user.id) {
          sessionStorage.removeItem(activeKey);
          setEmailSession(false);
          go("request");
          report(expired);
          return;
        }
        const { error } = await changingClient.auth.updateUser({ password });
        if (error) {
          report(errorText(error));
          return;
        }
        sessionStorage.removeItem(activeKey);
        form.reset();
        setEmail(data.session.user.email ?? "");
        const result = await changingClient.auth.signOut({ scope: "local" });
        setEmailSession(false);
        go("login");
        inform(
          result.error
            ? "Password updated. Close this tab and sign in again."
            : "Password updated. Sign in with your new password.",
        );
        return;
      }
      const { error } = await cloud.auth.signInWithPassword({ email: address, password });
      if (error) {
        report(errorText(error));
        return;
      }
      sessionStorage.removeItem(pending);
      form.reset();
      try {
        const data = (await cloudRequest("workspace")) as Workspace;
        show(data);
      } catch (e) {
        await cloud.auth.signOut({ scope: "local" });
        report(
          (e as Error)?.message?.includes("editor access")
            ? "This account does not have editor access."
            : "Signed in, but the workspace could not load. Please retry.",
        );
      }
    } catch {
      report(offline);
    } finally {
      setProgress(false);
    }
  }
  if (window.top !== window.self) return <p>Open the editor in its own tab.</p>;
  if (workspace) return <div data-refresh={epoch}>{children(workspace)}</div>;
  const changing = mode === "change";
  return (
    <div className="login">
      <header>
        <strong>HEIMER STUDIOS</strong>
        <a href="/">
          View website <ArrowUpRight />
        </a>
      </header>
      <main>
        <form key={mode} onSubmit={submit}>
          <div className="login-kicker">
            <LockKeyhole /> Studio admin
          </div>
          <h1 className={mode === "login" ? "" : "smaller"}>
            {
              {
                login: "Sign in",
                request: "Reset password",
                sent: "Check email",
                change: "New password",
              }[mode]
            }
          </h1>
          {notice && <p role="status">{notice}</p>}
          {mode === "request" && (
            <p>Enter your studio email once. Open the newest email and choose Reset password.</p>
          )}
          {mode === "sent" && (
            <p role="status">
              If the account exists, a reset link is on its way. Check your inbox and spam folder.
              Open the newest link once and set your password in the tab that opens.
            </p>
          )}
          {(mode === "login" || mode === "request") && (
            <>
              <label htmlFor="email">Studio email</label>
              <input
                id="email"
                type="email"
                name="email"
                autoComplete="username"
                autoCapitalize="none"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
              />
            </>
          )}
          {(mode === "login" || changing) && (
            <>
              <label htmlFor="password">{changing ? "New password" : "Password"}</label>
              <div className="login-secret">
                <input
                  id="password"
                  type={visible ? "text" : "password"}
                  name="password"
                  required
                  minLength={changing ? 10 : undefined}
                  autoComplete={changing ? "new-password" : "current-password"}
                  placeholder={changing ? "At least 10 characters" : "Enter your password"}
                />
                <button
                  type="button"
                  aria-label={visible ? "Hide password" : "Show password"}
                  onClick={() => reveal(!visible)}
                >
                  {visible ? <EyeOff /> : <Eye />}
                </button>
              </div>
            </>
          )}
          {changing && (
            <>
              <label htmlFor="confirm">Confirm new password</label>
              <input
                id="confirm"
                type="password"
                name="confirm"
                required
                minLength={10}
                autoComplete="new-password"
                placeholder="Repeat new password"
              />
            </>
          )}
          {mode === "login" && (
            <button
              className="login-help"
              type="button"
              disabled={progress}
              onClick={() => go("request")}
            >
              Forgot password?
            </button>
          )}
          {message && <p role="alert">{message}</p>}
          {mode !== "sent" && (
            <button
              type="submit"
              className="login-enter"
              disabled={progress || (mode === "request" && waiting)}
            >
              {progress
                ? "Connecting…"
                : mode === "request"
                  ? waiting
                    ? "Wait " + remaining + "s"
                    : "Send reset link"
                  : changing
                    ? "Save new password"
                    : "Sign in"}{" "}
              <ArrowRight />
            </button>
          )}
          {mode === "sent" && (
            <button
              type="button"
              className="login-help back"
              disabled={waiting}
              onClick={() => go("request")}
            >
              {waiting ? "Request another in " + remaining + "s" : "Request another link"}
            </button>
          )}
          {mode !== "login" && (
            <button
              className="login-help back"
              type="button"
              disabled={progress}
              onClick={() => void back()}
            >
              Back to sign in
            </button>
          )}
        </form>
      </main>
      <footer>
        Heimer Studios <span>Private workspace</span>
      </footer>
    </div>
  );
}
