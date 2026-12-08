# GitHub Pages par host karna (free)

Site ka URL repo ke naam se banega:
`https://multiverse1659-ux.github.io/project-migration-hub/`

## Steps

1. **Lovable mein Publish karo** (site public honi chahiye) aur wo URL copy karo, jaise `https://xyz.lovable.app`.
2. Repo clone karo (ya purana folder `git pull` karo), aur is zip ki files repo ke upar paste/overwrite karo.
3. Repo folder mein terminal kholo:
   ```bash
   node scripts/localize-assets.mjs https://xyz.lovable.app
   ```
   Ye aapke saare images/videos (51 files, ~54 MB) Lovable se `public/__l5e/` mein download kar dega. Bina iske GitHub par works khali dikhenge, kyunki wo files Lovable ke storage mein hain, repo mein nahi.
4. Push karo:
   ```bash
   git add .
   git commit -m "GitHub Pages hosting"
   git push
   ```
5. GitHub repo -> **Settings -> Pages -> Source: GitHub Actions**. (Repo **public** honi chahiye.)
6. **Actions** tab mein "Deploy to GitHub Pages" chalega. 1-2 minute baad site live.

Iske baad `main` par har push (Lovable ke changes bhi) site ko apne aap update karega.

## Yaad rakhna

- Lovable mein naya image/video upload karo to step 3 dobara chalao (jo files pehle se hain wo skip ho jati hain), phir push karo.
- Hero aur last card ki 4 images abhi template ki site (`kedhar-components.pages.dev`) se load hoti hain. Safe rehne ke liye unhe `public/assets/` mein save karke `HeimerStudios.tsx` mein `TEMPLATE_ASSETS` ko `` `${import.meta.env.BASE_URL}assets/` `` kar do.
- **Domain lene ke baad:** `.github/workflows/deploy.yml` mein `SITE_BASE:` wali line ko `SITE_BASE: /` kar do (custom domain par site root par hoti hai).
- Agar `<naam>.github.io` jaisa saaf URL chahiye to naya GitHub account/org banao aur repo ka naam `<org>.github.io` rakho. `multiverse1659-ux.github.io` aapki portfolio ke paas hai, to wo naam dobara nahi mil sakta.
