import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { Session } from "../../studio/session";
const mock = vi.hoisted(() => ({
  auth: {
    getSession: vi.fn(),
    signOut: vi.fn(),
    signInWithPassword: vi.fn(),
    onAuthStateChange: vi.fn(),
    resetPasswordForEmail: vi.fn(),
    exchangeCodeForSession: vi.fn(),
    updateUser: vi.fn(),
  },
  recovery: {
    setSession: vi.fn(),
    getSession: vi.fn(),
    updateUser: vi.fn(),
    signOut: vi.fn(),
    resetPasswordForEmail: vi.fn(),
  },
  owner: vi.fn(),
  workspace: vi.fn(),
}));
vi.mock("../../studio/cloud", () => ({
  cloud: { auth: mock.auth },
  recovery: { auth: mock.recovery },
  validateRecoveryOwner: mock.owner,
  cloudRequest: mock.workspace,
  clearEditor: vi.fn(),
  renewMedia: vi.fn().mockResolvedValue(undefined),
}));
beforeEach(() => {
  vi.clearAllMocks();
  mock.recovery.signOut.mockResolvedValue({ error: null });
  mock.owner.mockResolvedValue(true);
  mock.auth.getSession.mockResolvedValue({ data: { session: null } });
  mock.auth.signOut.mockResolvedValue({ error: null });
  mock.auth.onAuthStateChange.mockReturnValue({
    data: { subscription: { unsubscribe: () => {} } },
  });
  history.replaceState(null, "", "/admin/");
});

let root: Root;
afterEach(() => {
  act(() => root.unmount());
  sessionStorage.clear();
  localStorage.clear();
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});
async function mount() {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  root = createRoot(document.body.appendChild(document.createElement("div")));
  await act(async () => root.render(<Session>{() => <div>Private editor</div>}</Session>));
}
function enter(id: string, value: string) {
  const input = document.querySelector<HTMLInputElement>("#" + id)!;
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}
async function click(text: string) {
  const button = Array.from(document.querySelectorAll("button")).find(
    (el) => el.textContent?.trim() === text,
  );
  expect(button).toBeEnabled();
  await act(async () => button!.click());
}
const role = (name: string) => document.querySelector('[role="' + name + '"]');
async function login() {
  await mount();
  enter("email", "Owner@example.org");
  enter("password", "mock-only");
  await click("Sign in");
}
it("explains a rejected login and sends reset only on a separate explicit request", async () => {
  mock.auth.signInWithPassword.mockResolvedValue({
    error: { status: 400, code: "invalid_credentials" },
  });
  mock.recovery.resetPasswordForEmail.mockResolvedValue({ error: null });
  await login();
  expect(role("alert")).toHaveTextContent("Forgot password");
  await click("Forgot password?");
  expect(mock.recovery.resetPasswordForEmail).not.toHaveBeenCalled();
  await click("Send reset link");
  expect(role("status")).toHaveTextContent("newest link once");
  expect(mock.recovery.resetPasswordForEmail).toHaveBeenCalledWith("owner@example.org", {
    redirectTo: "https://heimerstudios.github.io/admin/",
  });
  expect(mock.workspace).not.toHaveBeenCalled();
});
it("uses a recovery session only to save a matching new password, then returns to sign in", async () => {
  history.replaceState(null, "", "/admin/?code=mock&sb_flow_id=mock-flow");
  const result = {
    data: { session: { user: { id: "test", email: "owner@example.org" } } },
    error: null,
  };
  mock.auth.exchangeCodeForSession.mockResolvedValue(result);
  mock.auth.getSession.mockResolvedValue(result);
  mock.auth.updateUser.mockResolvedValue({ error: null });
  await mount();
  expect(document.querySelector("#password")).toBeInTheDocument();
  expect(location.search).toBe("");
  expect(mock.auth.exchangeCodeForSession).toHaveBeenCalledWith("mock", { flowId: "mock-flow" });
  enter("password", "one-strong-mock");
  enter("confirm", "another-mock");
  await click("Save new password");
  expect(role("alert")).toHaveTextContent("do not match");
  expect(mock.auth.updateUser).not.toHaveBeenCalled();
  enter("confirm", "one-strong-mock");
  await click("Save new password");
  expect(role("status")).toHaveTextContent("Password updated");
  expect(mock.auth.updateUser).toHaveBeenCalledTimes(1);
  expect(mock.auth.signOut).toHaveBeenCalledWith({ scope: "local" });
  expect(mock.workspace).not.toHaveBeenCalled();
});
it("handles a used link without revealing the editor or stale URL parameters", async () => {
  history.replaceState(null, "", "/admin/#error=access_denied&error_code=otp_expired");
  await mount();
  expect(role("alert")).toHaveTextContent("expired");
  expect(location.hash).toBe("");
  expect(mock.auth.updateUser).not.toHaveBeenCalled();
  expect(mock.workspace).not.toHaveBeenCalled();
});
it("rejects a link from a different browser without a matching verifier", async () => {
  history.replaceState(null, "", "/admin/?code=mock");
  mock.auth.exchangeCodeForSession.mockResolvedValue({
    data: { session: null },
    error: { code: "pkce_code_verifier_not_found" },
  });
  await mount();
  expect(role("alert")).toHaveTextContent("same browser");
  expect(mock.auth.updateUser).not.toHaveBeenCalled();
  expect(mock.workspace).not.toHaveBeenCalled();
});
it("opens the editor after a regular successful password sign-in", async () => {
  mock.auth.signInWithPassword.mockResolvedValue({ error: null });
  mock.workspace.mockResolvedValue({});
  await login();
  expect(document.body).toHaveTextContent("Private editor");
});

const validSession = {
  data: { session: { user: { id: "owner", email: "owner@example.org" } } },
  error: null,
};
it("accepts email recovery on a fresh browser and never loads the private workspace", async () => {
  history.replaceState(
    null,
    "",
    "/admin/#type=recovery&access_token=fake-access&refresh_token=fake-refresh",
  );
  mock.recovery.setSession.mockImplementation(async () => {
    expect(location.hash).toBe("");
    return validSession;
  });
  mock.recovery.getSession.mockResolvedValue(validSession);
  mock.recovery.updateUser.mockResolvedValue({ error: null });
  await mount();
  expect(mock.owner).toHaveBeenCalledOnce();
  expect(mock.auth.exchangeCodeForSession).not.toHaveBeenCalled();
  enter("password", "strong-example");
  enter("confirm", "strong-example");
  await click("Save new password");
  expect(mock.recovery.updateUser).toHaveBeenCalledOnce();
  expect(mock.recovery.signOut).toHaveBeenCalledWith({ scope: "local" });
  expect(mock.auth.updateUser).not.toHaveBeenCalled();
  expect(role("status")).toHaveTextContent("Password updated");
  expect(mock.workspace).not.toHaveBeenCalled();
});
it("does not load the editor or reset form for non-owners", async () => {
  history.replaceState(null, "", "/admin/#type=recovery&access_token=fake&refresh_token=fake");
  mock.recovery.setSession.mockResolvedValue(validSession);
  mock.owner.mockResolvedValue(false);
  await mount();
  expect(role("alert")).toHaveTextContent("does not have editor access");
  expect(mock.recovery.signOut).toHaveBeenCalled();
  expect(mock.workspace).not.toHaveBeenCalled();
  expect(document.getElementById("confirm")).toBeNull();
});
it("rejects incomplete recovery credentials and non-recovery sign-ins", async () => {
  history.replaceState(null, "", "/admin/#type=invite&access_token=fake&refresh_token=fake");
  await mount();
  expect(location.hash).toBe("");
  expect(mock.recovery.setSession).not.toHaveBeenCalled();
  expect(mock.workspace).not.toHaveBeenCalled();
});
it("restores the password form after a reload when a valid recovery is in progress", async () => {
  history.replaceState(null, "", "/admin/#error=access_denied&error_code=otp_expired");
  sessionStorage.setItem("heimer-studio-email-reset", "owner");
  mock.recovery.getSession.mockResolvedValue(validSession);
  await mount();
  expect(document.getElementById("confirm")).toBeInTheDocument();
  expect(mock.workspace).not.toHaveBeenCalled();
  await click("Back to sign in");
  expect(mock.recovery.signOut).toHaveBeenCalledOnce();
  expect(sessionStorage.getItem("heimer-studio-email-reset")).toBeNull();
});
it("explains rate limits and prevents repeated email requests", async () => {
  mock.recovery.resetPasswordForEmail.mockResolvedValue({
    error: {
      status: 429,
      code: "over_email_send_rate_limit",
      message: "email rate limit exceeded",
    },
  });
  await mount();
  await click("Forgot password?");
  enter("email", "owner@example.org");
  await click("Send reset link");
  expect(role("alert")).toHaveTextContent("No new email was sent");
  expect(document.querySelector("button[type=submit]")).toBeDisabled();
  await click("Back to sign in");
  await click("Forgot password?");
  expect(document.querySelector("button[type=submit]")).toBeDisabled();
  expect(mock.recovery.resetPasswordForEmail).toHaveBeenCalledOnce();
});
