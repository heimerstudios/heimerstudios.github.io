import { useCallback, useEffect, useState } from "react";
import { Smartphone, Wifi, Unplug, QrCode } from "lucide-react";
import { Dialog } from "./panels";
import { request } from "./editor";

type Access = {
  state: "off" | "waiting" | "connected";
  addresses: string[];
  url?: string;
  code?: string;
  expires?: number;
  qr?: string[];
};
const local = location.hostname === "127.0.0.1";

function QR({ rows }: { rows: string[] }) {
  const path = rows
    .map((row, y) =>
      row
        .split("")
        .map((b, x) => (b === "1" ? "M" + x + " " + y + "h1v1h-1z" : ""))
        .join(""),
    )
    .join("");
  return (
    <svg
      className="pair-code"
      viewBox={[-4, -4, rows.length + 8, rows.length + 8].join(" ")}
      role="img"
      aria-label="Scan with your phone camera to pair"
      shapeRendering="crispEdges"
    >
      <path fill="black" d={path} />
    </svg>
  );
}
export function PhoneAccess() {
  const [open, show] = useState(false);
  const [data, set] = useState<Access | null>(null);
  const [address, choose] = useState("");
  const [error, fail] = useState("");
  const [busy, wait] = useState(false);
  const [now, tick] = useState(Date.now());
  const refresh = useCallback(
    async (action?: "start" | "stop") => {
      if (action) wait(true);
      try {
        const result = await request<Access>(
          action ? "phone/" + action : "phone",
          action ? { address } : undefined,
        );
        set(result);
        if (!result.addresses.includes(address)) choose(result.addresses[0] ?? "");
        fail("");
      } catch (e) {
        fail((e as Error).message);
      } finally {
        if (action) wait(false);
      }
    },
    [address],
  );
  useEffect(() => {
    if (!local || busy) return;
    void refresh();
    const id = setInterval(
      () => {
        if (!document.hidden) void refresh();
      },
      open ? 2500 : 12000,
    );
    return () => clearInterval(id);
  }, [refresh, open, busy]);
  useEffect(() => {
    if (!open) return;
    tick(Date.now());
    const id = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(id);
  }, [open]);
  if (!local) return null;
  const active = data && data.state !== "off";
  const seconds = Math.max(0, Math.ceil(((data?.expires ?? 0) - now) / 1000));
  const remaining = Math.floor(seconds / 60) + "m " + String(seconds % 60).padStart(2, "0") + "s";
  return (
    <>
      <button className={"phone-link" + (active ? " live" : "")} onClick={() => show(true)}>
        <Smartphone />
        {active
          ? data.state === "connected"
            ? "Phone connected"
            : "Pairing active"
          : "Phone access"}
        {active && <i />}
      </button>
      {open && (
        <Dialog title="Phone access" close={() => show(false)}>
          <div className="dlg-body phone-info">
            {!data && !error && <p>Checking the local network…</p>}
            {data?.state === "off" && (
              <>
                <div className="phone-lead">
                  <Wifi />
                  <strong>Connect on the same Wi-Fi</strong>
                </div>
                <p>
                  Keep this Mac awake and the editor running. Turn on pairing to connect one phone
                  to this workspace.
                </p>
                {data.addresses.length ? (
                  <label>
                    Mac network address
                    <select value={address} onChange={(e) => choose(e.target.value)}>
                      {data.addresses.map((ip) => (
                        <option key={ip}>{ip}</option>
                      ))}
                    </select>
                  </label>
                ) : (
                  <p className="problem">Connect your Mac to a private network, then try again.</p>
                )}
                <p>
                  Use trusted home Wi-Fi only. This local HTTP connection is unencrypted. Anyone
                  with the pairing code on this network can edit your draft and apply changes
                  locally.
                </p>
              </>
            )}
            {data?.state === "waiting" && (
              <>
                <p>
                  Scan with your phone camera on the same Wi-Fi. The one-time code expires in{" "}
                  <b>{remaining}</b>.
                </p>
                {!!data.qr?.length && <QR rows={data.qr} />}
                <div className="manual">
                  <small>Or open this address on your phone</small>
                  <strong>{data.url}</strong>
                  <span>
                    {data.code?.slice(0, 4)} {data.code?.slice(4)}
                  </span>
                </div>
                <p>Only pair on trusted Wi-Fi. Stop access here when finished.</p>
              </>
            )}
            {data?.state === "connected" && (
              <>
                <div className="phone-lead">
                  <Smartphone />
                  <strong>One phone connected</strong>
                </div>
                <p>
                  The phone can edit this Mac’s draft and apply local changes. Saved edits sync when
                  the other editor is idle. Finish edits on one device before switching.
                </p>
                <p>
                  Access ends in <b>{remaining}</b> or when this server stops.
                </p>
              </>
            )}
            {error && (
              <p className="problem" role="alert">
                {error}
              </p>
            )}
          </div>
          <div className="dlg-foot">
            <button className="secondary" onClick={() => show(false)}>
              Close
            </button>
            {active ? (
              <button className="primary" disabled={busy} onClick={() => void refresh("stop")}>
                <Unplug />
                Stop access
              </button>
            ) : (
              <button
                className="primary"
                disabled={busy || !address}
                onClick={() => void refresh("start")}
              >
                <QrCode />
                Start pairing
              </button>
            )}
          </div>
        </Dialog>
      )}
    </>
  );
}
