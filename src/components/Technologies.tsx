import { ScrambleText } from "./ScrambleText";
import "./heimer.css";
import "./technologies.css";

const dmg = "DRIVIN-1.0.0-beta.1.dmg";
const digest = "6c1fa7866eb3dd7ea170946db759f879f7f6a69406c4b7a9274c2e2beec873cf";
const base = import.meta.env.BASE_URL;
const enabled = import.meta.env["VITE_DRIVIN_PREVIEW"] === "local";

// A fixed isometric height field on the three layers of the DRIVIN mark.
function ridge(x: number, y: number) {
  const peak = (a: number, b: number, w: number) => Math.exp(-((x - a) ** 2 + (y - b) ** 2) / w);
  return (
    Math.sin(Math.PI * x) *
    Math.sin(Math.PI * y) *
    (15 +
      137 * peak(0.38, 0.47, 0.026) +
      92 * peak(0.66, 0.42, 0.035) +
      64 * peak(0.55, 0.72, 0.03) +
      12 * Math.sin(x * 32 + y * 12) +
      8 * Math.sin(y * 41 - x * 9) +
      4 * Math.sin(x * 61 + y * 46))
  );
}
const coordinate = (x: number, y: number) =>
  Math.round(320 + (x - y) * 272) + "," + Math.round(268 + (x + y - 1) * 135 - ridge(x, y));
const curves = Array.from(
  { length: 56 },
  (_, j) => "M" + Array.from({ length: 81 }, (_, i) => coordinate(i / 80, j / 55)).join("L"),
);

function TerrainMark() {
  return (
    <svg className="ht-art" viewBox="0 0 640 620" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="ht-metal">
          <stop stopColor="#8b8b8b" />
          <stop offset=".22" stopColor="#262626" />
          <stop offset=".49" stopColor="#626262" />
          <stop offset=".5" stopColor="#d6d6d6" />
          <stop offset=".57" stopColor="#929292" />
          <stop offset=".94" stopColor="#343434" />
          <stop offset="1" stopColor="#dedede" />
        </linearGradient>
        <linearGradient id="ht-face" x2=".35" y2="1">
          <stop stopColor="#101010" />
          <stop offset=".78" stopColor="#4b4b4b" />
          <stop offset="1" stopColor="#171717" />
        </linearGradient>
        <linearGradient id="ht-snow" x2=".2" y2="1">
          <stop stopColor="#b6b6b6" />
          <stop offset="1" stopColor="#090909" />
        </linearGradient>
        <radialGradient id="ht-shadow">
          <stop />
          <stop offset="1" stopOpacity="0" />
        </radialGradient>
        <g id="ht-plate">
          <path
            fill="url(#ht-metal)"
            d="M48 268v16q0 7 10 12l248 123q14 7 28 0l248-123q10-5 10-12v-16z"
          />
          <path
            fill="url(#ht-face)"
            stroke="#ddd"
            strokeWidth="1.5"
            d="M58 259l248-123q14-7 28 0l248 123q20 9 0 18L334 400q-14 7-28 0L58 277q-20-9 0-18Z"
          />
          {[0, 1, 2].map((i) => (
            <path
              key={i}
              stroke="white"
              strokeWidth="3"
              strokeLinecap="round"
              d={`M${101 + i * 10} ${307 + i * 5}v3`}
            />
          ))}
        </g>
      </defs>
      <ellipse cx="320" cy="506" rx="300" ry="110" fill="url(#ht-shadow)" />
      <use href="#ht-plate" y="134" />
      <use href="#ht-plate" y="67" />
      <g className="ht-top">
        <use href="#ht-plate" />
        <g fill="url(#ht-snow)" stroke="#eee" strokeWidth="1" strokeLinejoin="round">
          {curves.map((curve, i) => (
            <path key={i} d={curve} />
          ))}
        </g>
      </g>
    </svg>
  );
}

function Heading({ text }: { text: string }) {
  return (
    <h2>
      <ScrambleText text={text} duration={1050} />
    </h2>
  );
}

export default function Technologies() {
  return (
    <div className="hs-root ht">
      <header className="ht-bar">
        <a className="hs-logo" href={base}>
          Heimer Studios
        </a>
        <nav aria-label="Heimer Technologies">
          <a href="#results">Benchmarks</a>
          <a href="#download">
            {enabled ? "Download" : "Beta status"} <span aria-hidden="true">↓</span>
          </a>
        </nav>
      </header>
      <main>
        <section className="ht-hero">
          <div className="ht-copy">
            <p className="ht-label">Heimer Technologies</p>
            <h1>
              <ScrambleText text="DRIVIN" reveal="intro" duration={1250} />
            </h1>
            <p className="ht-lead">
              Browse your Google Drive libraries on Mac. Bring the models and textures you need into
              Blender.
            </p>
            <a className="ht-cta" href="#download">
              {enabled ? "Get the Mac beta" : "View beta details"} <span aria-hidden="true">↓</span>
            </a>
          </div>
          <TerrainMark />
          <div className="ht-caption">
            <span>01 / Software &amp; add-ons</span>
            <span>DRIVIN for Blender · Beta 1</span>
          </div>
        </section>
        <section className="ht-block ht-workflow">
          <Heading text="IN BLENDER" />
          <ol>
            <li>
              <h3>Find an asset</h3>
              <p>
                Search across connected Drives or filter by account. Try a thumbnail before
                requesting a full model render.
              </p>
            </li>
            <li>
              <h3>Import into a scene</h3>
              <p>
                With DRIVIN running, open its tab in Blender’s sidebar. Choose a model or texture to
                fetch a local copy for your scene.
              </p>
            </li>
            <li>
              <h3>Restore a pack</h3>
              <p>
                Open Plugins to check True Terrain backups by account. Restore the files a selection
                needs and keep your own copy of the originals.
              </p>
            </li>
          </ol>
        </section>
        <section id="results" className="ht-block">
          <Heading text="TEST RESULTS" />
          <div className="ht-stats">
            <div>
              <strong>10,000</strong>
              <span>Sample assets across two catalogs</span>
            </div>
            <div>
              <strong>
                218.1<small> ms</small>
              </strong>
              <span>Median catalog reload · 4 runs</span>
            </div>
            <div>
              <strong>
                3.48<small> ms</small>
              </strong>
              <span>Median name search · 7 runs</span>
            </div>
          </div>
          <p className="ht-detail">
            DRIVIN 1.0 Beta 1 on one Apple Silicon Mac. Local engine timings exclude the network,
            rendering and interface. The first catalog load took 344.13 ms.
          </p>
          <details>
            <summary>Search measurements</summary>
            <table>
              <thead>
                <tr>
                  <th>Query</th>
                  <th>Matches</th>
                  <th>Median</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ["Tree 01230", "2", "3.48"],
                  ["ext:fbx", "1,000", "0.15"],
                  ["type:model tree", "1,000", "0.35"],
                  ["forest", "10,000", "2.76"],
                  ["-ext:png", "1,000", "0.93"],
                ].map(([q, n, t]) => (
                  <tr key={q}>
                    <th scope="row">{q}</th>
                    <td>{n}</td>
                    <td>{t} ms</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
          <details open>
            <summary>Blender 5.3.1 and backup checks</summary>
            <p>
              14 of 15 automated suites passed, including a restored mesh, linked project files and
              three simulated True Terrain selections. Drag and drop remains unverified because the
              test environment blocked the local connection.
            </p>
            <p>
              In a separate RC4 check, Drive reported matching sizes and SHA-256 checksums for 670
              of 670 backup files across three accounts (21.54 GB). This compared metadata only. A
              full restore was outside that test.
            </p>
          </details>
        </section>
        <section id="download" className="ht-block ht-download">
          <div>
            <p className="ht-label">Private preview / 1.0 Beta 1</p>
            <Heading text={enabled ? "GET DRIVIN" : "BETA STATUS"} />
            {enabled ? (
              <a className="ht-cta" download={dmg} href={base + "downloads/" + dmg}>
                Download .dmg <span aria-hidden="true">↓</span>
              </a>
            ) : (
              <p>DRIVIN is in private testing. Public downloads are closed.</p>
            )}
          </div>
          <div>
            <h3>macOS 14+ · Apple Silicon</h3>
            {enabled ? (
              <>
                <p>
                  13.46 MB including DRIVIN for Blender 5.3. This build is ad-hoc signed and has no
                  Apple notarization. If macOS blocks it, wait for a signed build.
                </p>
                <p>
                  Open the disk image and copy DRIVIN to Applications. In Blender Preferences,
                  choose Add-ons → Install from Disk and select the included ZIP.
                </p>
              </>
            ) : (
              <p>
                The current beta pairs the Mac app with DRIVIN for Blender 5.3. We’re testing
                imports, previews and asset recovery before public release.
              </p>
            )}
            <details>
              <summary>Google Drive setup and storage</summary>
              <p>
                You can browse local folders without signing in. Cloud access requires your own
                Google Desktop OAuth client with Drive API access. Browsing uses read-only access.
                Uploads require separate permission. Credentials are kept in Keychain. Local caches
                can remain after sign-out.
              </p>
            </details>
            {enabled && (
              <details>
                <summary>Verify the download · SHA-256</summary>
                <code>{digest}</code>
              </details>
            )}
          </div>
        </section>
        <footer className="ht-block ht-end">
          <p className="ht-label">Heimer Technologies</p>
          <p>
            Heimer Studios builds creative software and Blender add-ons here. Future research will
            explore AI and artificial general intelligence.
          </p>
          <a href={base}>← Back to Heimer Studios</a>
        </footer>
      </main>
    </div>
  );
}
