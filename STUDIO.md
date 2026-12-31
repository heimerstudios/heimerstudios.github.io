# Heimer Studio online

Open [Studio admin](https://heimerstudios.github.io/admin/) on a phone or computer. Sign in with the studio admin account and its separate password. Only the verified owner can access drafts, upload files or publish. Use **Sign out** on shared devices.

- Pick a gallery and choose **Upload** or **From library**. Uploads support JPG, PNG, WebP, MP4 and WebM up to 50 MB each. Uploading a video generates a cover.
- Switch between **Desktop** and **Mobile**. Mobile follows desktop until you make a mobile edit. **Match desktop** links the layouts again. Use **Preview** to check the selected width.
- Open **Pricing** to change packages. Drafts save automatically. Wait for saving to finish before switching devices.
- Choose **Review** and **Publish** to make changes public. Refresh the website to check. **Version history** restores an earlier publication to a draft. Publish it to make the restored version live.

The website can display the bundled portfolio if the cloud is unavailable. Removing an item from a gallery does not delete previously published media URLs. The public site reads the published catalog only. The editor uses Supabase Auth and row-level permissions. Never put a service key or admin password into the repo.

## Private agreements

Open [Workspace → Agreements](https://heimerstudios.github.io/admin/#agreements) after signing in. Use **New agreement** for a one-time project or choose **Monthly retainer**. Fill in the client or project name to save an unfinished draft. **Save draft** and **⌘S** save your edits. Use the address bar to bookmark a saved draft in the admin workspace. This address is for the editor only.

- **Clauses** lets you search the master terms and the selected order terms by number or wording. Edit a block for this client, compare it with the original and restore it if needed.
- **Extra terms** lets you add and reorder conditions. The preview combines them with the order and included terms. Review the payment clauses manually when the standard schedule is hidden.
- In **Templates**, use **Save version** to create a private revision. Each client draft keeps its starting versions. **Version history** can load an older copy for review. Save it as another revision to use it going forward.
- The copy button starts a fresh client draft with the original template references, service and order type. Client details, fees, scope and custom terms are left out. **Archive** moves a draft out of the active list, and **Restore** brings it back.
- On smaller screens use **Preview** and **Edit** to switch views. Saving is manual. If another tab saves first, keep a copy of your pending edits and reload before trying again.

The online workspace saves through the `agreement-workspace` Supabase Edge Function. The function checks the signed-in owner against the existing private editor policy before accessing a separate private Storage bucket. Opening the workspace on a new device loads the latest saved data. The 8 MB limit includes all drafts and template revisions. The two latest saved snapshots are retained in normal operation.

To send an agreement, choose **New agreement** and set **Order type** to **Monthly retainer** or **One-time project**. When a private revision exists, select **Use published terms for signing**. For a saved private draft, **Make a copy with published terms** preserves the original. Review the signing copy before sharing. Enter the project label, one service category, all deliverables, the fee in whole rupees and any extra terms. For a retainer enter the first month's fee and specify later fee changes under **Extra terms**. Select **Save draft → Create client link → Copy client link**. Send only the client link. Use **Open** to check it first. The address bar in the admin panel is a private bookmark.

Anyone with the client link can read the agreed scope, price and extra terms. The client fills in their details and verifies their own email. An admin contact email does not restrict the recipient. The studio checks the quote reference, scope, extra terms and identity against the submitted order before accepting it. Use **Revoke** to stop further use. Saving changes to a shared draft or archiving it also revokes the link. Create a fresh link for the new terms. Signed records are unaffected.

Links use the published v1.1 master and applicable terms. To keep the agreement copy consistent, private template revisions and direct clause edits cannot be shared for signing. Record written variations under **Extra terms**. The existing signing workflow accepts 800 characters each for scope and for the combined timeline and extra terms. Published retainer links use the standard three-month minimum. The scope and extra terms go into the order record and the emailed copy. Saving alone does not send email or publish any agreement data to the portfolio.

For maintainers, the function source lives in `backend/agreement-workspace/`. Deploy `index.ts` as `agreement-workspace` with JWT verification enabled. Deploy `client-order.ts` as `client-order` with its own random link token check and no admin JWT requirement. Include the shared modules, `deno.json` and the public `src/lib/client-config.ts` at their repository-relative paths. Keep production invitation tokens out of Git, logs and analytics. The GitHub Pages workflow deploys only the website. Keep privileged credentials in the Edge runtime and keep the storage bucket private.

# Heimer Studio on your Mac

Double-click **Open-Studio.command** in Finder, or run `npm run studio` from this project and open [Heimer Studio](http://127.0.0.1:47831/). Keep the Terminal window open while editing. Press Control+C there to stop it. If you reopen the launcher while Studio is running, it opens another tab. Wait for the current draft to save before switching devices.

The editor starts on the Mac's loopback interface. Anyone using this Mac while the server is running can open it. This offline workspace edits local source files independently of the cloud editor. Some original site artwork may need an internet connection.

The Mac version of **Agreements** keeps a separate copy in the local, Git-ignored `.studio/agreements.json` file. Anyone using the local editor or a paired session can access these drafts. Local edits do not sync to the online workspace.

## Pair a phone

1. Connect both devices to the same trusted private Wi-Fi. Your Mac can also be connected by Ethernet on that local network. Keep the Mac awake and Studio running. Personal data, uploads and the session travel over local HTTP without encryption. Avoid public Wi-Fi, port forwarding and public tunnels.
2. On your Mac, open **Phone access** in the studio sidebar. Choose the Mac's local network address if there are multiple choices, then press **Start pairing**.
3. Within five minutes, scan the QR code with the phone camera. If the camera does not recognize the QR, open the displayed address in Safari or Chrome and enter the eight-digit code instead. Keep the code private. The first successful pairing has full editing access to the local workspace.
4. On your phone the editor defaults to the mobile layout. Tap the menu icon to change galleries. Wait for each draft to save before switching devices. The other editor checks for edits every four seconds while idle. Finish open dialogs before switching.
5. On the Mac select **Phone connected → Stop access** when done. The session also ends after two hours or when Studio stops. Pair again for a new session.

If the phone cannot connect, use the exact displayed network address, including the port. The Mac-only address 127.0.0.1 points to the phone itself when entered there. Check that both devices are on the same subnet and that guest isolation is off for your home network. If macOS asks about local network access, review the request for the studio process. Do not disable the firewall. Network availability depends on your Mac and router.

## Add work

1. Choose **Featured Work** or a service. Choose **Upload** and drop in your files or browse. Studio accepts JPG, PNG, WebP, MP4 and WebM up to 95 MiB each. For video, use a codec your browser can play, such as H.264 in MP4. The browser creates a cover automatically.
2. To reuse existing work, choose **From library**. Uploading in **Asset library** alone keeps the item out of the galleries.
3. Drag the numbered handle with a mouse or finger. You can also select a tile and use the arrows, select a position from the numbered menu or open **Edit** and type a position. The gallery places the next tile at the lowest available top edge, starting on the left when heights match. **View** zoom changes only the editing surface.
4. Use **−** and **+** to change the selected frame height. Tap the percentage to reset its height. **Resize** opens width, height, shape, image fit and focus controls. Select **Full row** to span a multi-column layout. Focus X and Y move the crop on axes where the image extends outside its frame. **Show full** keeps the complete image visible. Use the reset arrow to restore the original frame. Preview and site share the same placement calculation.
5. Select **Mobile** to see the phone layout. Choose a preview width or expand the preview. Each gallery follows desktop until you change its selection, order or framing on mobile. After that, new desktop uploads need to be added to that mobile gallery separately. **Match desktop** links that gallery again. Titles and covers are shared. **Layout** controls Featured Work columns and spacing separately for each device.

## Edit prices

Open **Pricing**, pick a category and choose **Edit package**. Edit the display price including the currency symbol, unit, name and features. Use one line per feature. Prices are shared by desktop, mobile and the enquiry form. **Edit notes** changes the relevant policy text. Both video categories share their notes, and the All projects notes appear across categories.

## Save and review

- Wait for the draft to finish saving before closing the window. Undo and redo apply to the current editing session.
- **Review → Apply locally** writes to this project's `src/content/site.json` and copies used new files to `public/work/uploads/`. It does not commit, push, or deploy anything. If this folder is a review copy, your other checkout stays separate.
- **Version history** shows the last 12 available snapshots. Restoring one puts it in the draft first. Check it before applying again.
- Drafts, staged uploads, history and the editor build live inside the ignored `.studio/` folder. Keep this folder with the project to retain drafts. Removing work from a gallery does not delete previously applied files from disk. Review old public uploads separately before publishing if you want their URLs to stop working.
- If a second tab saved changes first, reload to see its draft. If the website files changed externally, save a backup of the draft before discarding it to reload the current site version.

## Technical checks

Run `npm test`, `npm run test:studio`, `npx tsc --noEmit` and `npm run build` to test the site and editor. Storage tests use temporary directories and pairing tests use isolated loopback sockets. Both leave your draft alone. The regular website build does not bundle the editor.
