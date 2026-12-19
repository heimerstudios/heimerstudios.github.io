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
  workspace: vi.fn(),
}));
vi.mock("../../studio/cloud", () => ({
  cloud: { auth: mock.auth },
  cloudRequest: mock.workspace,
  clearEditor: vi.fn(),
  renewMedia: vi.fn().mockResolvedValue(undefined),
}));
beforeEach(() => {
  vi.clearAllMocks();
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
  mock.auth.resetPasswordForEmail.mockResolvedValue({ error: null });
  await login();
  expect(role("alert")).toHaveTextContent("Forgot password");
  await click("Forgot password?");
  expect(mock.auth.resetPasswordForEmail).not.toHaveBeenCalled();
  await click("Send reset link");
  expect(role("status")).toHaveTextContent("same browser");
  expect(mock.auth.resetPasswordForEmail).toHaveBeenCalledWith("owner@example.org", {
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
