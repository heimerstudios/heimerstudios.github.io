/** Portfolio media is served from public/work or the local CDN mirror.
 * The viewer links to the original Drive file when available. */
export type Media = { type: "image" | "video"; src: string; title: string; aspect: "landscape" | "portrait" | "square"; poster?: string; drive?: string }

export const FEATURED: Media[] = [
  {
    "type": "video",
    "title": "PS5 Animation",
    "src": "/work/featured/ps5-animation.mp4",
    "aspect": "landscape",
    "poster": "/work/featured/ps5-animation-cover.webp"
  },
  {
    "type": "video",
    "title": "Showreel 01",
    "src": "/work/featured/showreel.mp4",
    "aspect": "portrait",
    "poster": "/work/featured/showreel-cover.webp"
  },
  {
    "type": "image",
    "title": "Apex — Side View",
    "src": "/work/featured/car-render.png",
    "aspect": "landscape"
  },
  {
    "type": "video",
    "title": "Perfume Visualization",
    "src": "/work/featured/product-visualization.mp4",
    "aspect": "square",
    "poster": "/work/featured/product-visualization-cover.webp"
  },
  {
    "type": "video",
    "title": "Red Bull Animation",
    "src": "/work/featured/redbull.mp4",
    "aspect": "portrait",
    "poster": "/work/featured/redbull-cover.webp"
  },
  {
    "type": "image",
    "title": "Gaming Mouse",
    "src": "/work/featured/gaming-mouse.webp",
    "aspect": "landscape"
  },
  {
    "type": "video",
    "title": "Beverage Can Visualization",
    "src": "/work/featured/product-visualization2.mp4",
    "aspect": "square",
    "poster": "/work/featured/product-visualization2-cover.webp"
  },
  {
    "type": "video",
    "title": "Showreel 02",
    "src": "/work/featured/showreel2.mp4",
    "aspect": "portrait",
    "poster": "/work/featured/showreel2-cover.webp"
  },
  {
    "type": "image",
    "title": "Apex — Silhouette",
    "src": "/work/featured/car-render02.webp",
    "aspect": "landscape"
  },
  {
    "type": "video",
    "title": "Mustang Animation",
    "src": "/__l5e/assets-v1/9bbeb007-7875-4169-b9ad-362b6f850119/mustang-animation-1l63Hs.mp4",
    "aspect": "landscape",
    "drive": "https://drive.google.com/file/d/1l63Hsw9FeFYDiVmubTbGJndf7g_8seQ4/view?usp=drivesdk",
    "poster": "/__l5e/assets-v1/291bd95a-1149-4790-b9f2-e9e1e56ac058/mustang-animation-1l63Hs-cover.webp"
  },
  {
    "type": "video",
    "title": "Advanced 3D Documentary Editing",
    "src": "/__l5e/assets-v1/078a9e35-c8be-430d-87e0-16fee059bed2/advanced-3d-documentary-editing-demo-1cnSdT.mp4",
    "aspect": "landscape",
    "drive": "https://drive.google.com/file/d/1cnSdTE08GctfVJziobaX6c1N0cAcoi-9/view?usp=drivesdk",
    "poster": "/__l5e/assets-v1/40d34eee-3b3d-4e1b-ae58-4c7eb4716315/advanced-3d-documentary-editing-demo-1cnSdT-cover.webp"
  },
  {
    "type": "video",
    "title": "Flex Style Editing",
    "src": "/__l5e/assets-v1/de33e19d-6d51-4364-a008-a0e37f3f965e/b-flex-style-editing-1U-SR4.mp4",
    "aspect": "portrait",
    "drive": "https://drive.google.com/file/d/1U-SR4sgO8ToBIWHvw8ecFiKC7h5WALdx/view?usp=drivesdk",
    "poster": "/__l5e/assets-v1/5456d5ed-c280-4fc5-92c9-0f8ca6a0bfa6/b-flex-style-editing-1U-SR4-cover.webp"
  },
  {
    "type": "video",
    "title": "Minimalistic + Mograph",
    "src": "/__l5e/assets-v1/68e4c63c-6a42-4feb-a612-2233bbc17104/d-minimalistic-mograph-style-1GxbKu.mp4",
    "aspect": "landscape",
    "drive": "https://drive.google.com/file/d/1GxbKuh4nxBLcfXKfpLKr78LFUNa1WWiU/view?usp=drivesdk",
    "poster": "/__l5e/assets-v1/31f930d5-b40b-4fe4-bb3d-a76a19a6c39f/d-minimalistic-mograph-style-1GxbKu-cover.webp"
  },
  {
    "type": "video",
    "title": "Explainer — Documentary Style",
    "src": "/__l5e/assets-v1/bd09c829-40bb-4d76-bac0-8a5ded2cd41c/c-explainer-documentary-style-1zAxER.mp4",
    "aspect": "landscape",
    "drive": "https://drive.google.com/file/d/1zAxERi4u19LhJQZRahLBuBU9DLaMBAsh/view?usp=drivesdk",
    "poster": "/__l5e/assets-v1/42fa42b8-96f2-4c60-a80a-ea9b73704d6e/c-explainer-documentary-style-1zAxER-cover.webp"
  },
  {
    "type": "video",
    "title": "One Minute of Gold",
    "src": "/__l5e/assets-v1/59238231-bd50-4117-bb4b-c1ba7983808f/02-one-minute-of-gold-1SXS2Q.mp4",
    "aspect": "portrait",
    "drive": "https://drive.google.com/file/d/1SXS2Qd3qGJTm2Owha50Co_LFdSRmmx63/view?usp=drivesdk",
    "poster": "/__l5e/assets-v1/43999bbb-d375-4cf5-a4e5-40d6d664c42e/02-one-minute-of-gold-1SXS2Q-cover.webp"
  },
  {
    "type": "video",
    "title": "Product Sale Promo",
    "src": "/__l5e/assets-v1/4051d502-d843-4769-9bb4-9c67bc800bcc/product-sale-promo-ad-2-render-1WK_DB.mp4",
    "aspect": "landscape",
    "drive": "https://drive.google.com/file/d/1WK_DBvAYg1XAAeOTb8e9bgm0HPwKz0a9/view?usp=drivesdk",
    "poster": "/__l5e/assets-v1/cfd2ffcf-196e-4f57-8db3-37593d2acf80/product-sale-promo-ad-2-render-1WK_DB-cover.webp"
  },
  {
    "type": "video",
    "title": "Motion Graphic",
    "src": "/__l5e/assets-v1/a55f6e0d-be84-4713-a314-2082b1937e76/motion-graphic-19HSUz.mp4",
    "aspect": "landscape",
    "drive": "https://drive.google.com/file/d/19HSUzgMUH2VhNfoUEZ-w2A83UUKlG5Dm/view?usp=drivesdk",
    "poster": "/__l5e/assets-v1/f3e0d793-1adf-4c2d-b91f-25e5be25d41c/motion-graphic-19HSUz-cover.webp"
  },
  {
    "type": "video",
    "title": "Featured Reel 01",
    "src": "/__l5e/assets-v1/1a33a6e8-aea2-4067-8c2e-13113b797a3a/nk93wajp7egwhhsic0y196xziv8-1hSsmg.mp4",
    "aspect": "landscape",
    "drive": "https://drive.google.com/file/d/1hSsmg0V-DqjoWtr6SFzK2oPng4i9zOcK/view?usp=drivesdk",
    "poster": "/__l5e/assets-v1/309f10e8-ca94-4271-8d81-77067869b7bf/nk93wajp7egwhhsic0y196xziv8-1hSsmg-cover.webp"
  },
  {
    "type": "video",
    "title": "Featured Reel 02",
    "src": "/__l5e/assets-v1/c458185c-7aa1-4f3a-a4af-68163478ac01/qbbjophzsdaaoacrbox4i0mwk4-1DEdlk.mp4",
    "aspect": "portrait",
    "drive": "https://drive.google.com/file/d/1DEdlkj3vwnQ_SGX5xhGbHRoqJAHFXHEZ/view?usp=drivesdk",
    "poster": "/__l5e/assets-v1/2d3325b7-649d-473f-aca5-c6c9a60e1953/qbbjophzsdaaoacrbox4i0mwk4-1DEdlk-cover.webp"
  },
  {
    "type": "video",
    "title": "Featured Reel 03",
    "src": "/__l5e/assets-v1/c79dec50-4078-4604-96c3-d509393c37ae/bg0zmy9bkzgyvf5yuslo3saxng-10BVsk.mp4",
    "aspect": "portrait",
    "drive": "https://drive.google.com/file/d/10BVskItirv4uXOAVpCnY1VALv1ihy8M-/view?usp=drivesdk",
    "poster": "/__l5e/assets-v1/aaac1071-e07a-46ea-af57-1f112163db34/bg0zmy9bkzgyvf5yuslo3saxng-10BVsk-cover.webp"
  },
  {
    "type": "video",
    "title": "Featured Reel 04",
    "src": "/__l5e/assets-v1/b685ca9c-637e-4eb4-b9b9-b203f3db1c95/knstc2johfpsa3tw0m51zey-1myGn4.mp4",
    "aspect": "landscape",
    "drive": "https://drive.google.com/file/d/1myGn4pTwYb0wA8LgfQR8uOVyu84w785K/view?usp=drivesdk",
    "poster": "/__l5e/assets-v1/256953b0-26c6-4906-b51d-aa7ccb9ca34b/knstc2johfpsa3tw0m51zey-1myGn4-cover.webp"
  },
  {
    "type": "video",
    "title": "Featured Reel 05",
    "src": "/__l5e/assets-v1/5adaf6fa-1c28-4bb4-aa52-06d358e715da/i6gkxhwjp9pxco0jrxg8aopha-15jutx.mp4",
    "aspect": "landscape",
    "drive": "https://drive.google.com/file/d/15jutxxktBYybB8QzdH6rKnDmavBxk-iG/view?usp=drivesdk",
    "poster": "/__l5e/assets-v1/7d79d60e-9216-4b9b-88e8-a2390ebba45d/i6gkxhwjp9pxco0jrxg8aopha-15jutx-cover.webp"
  },
  {
    "type": "video",
    "title": "Featured Reel 06",
    "src": "/__l5e/assets-v1/4f1aaaff-763f-4f91-803a-f7d3bde10523/yvnb8iwut6dwjvqeekml28za2a-1goml2.mp4",
    "aspect": "portrait",
    "drive": "https://drive.google.com/file/d/1goml2nwyUjcUsJZuTtEIMgG3FCh-BCqn/view?usp=drivesdk",
    "poster": "/__l5e/assets-v1/3e2ae041-f8f4-4408-99a1-06818fee12c6/yvnb8iwut6dwjvqeekml28za2a-1goml2-cover.webp"
  }
]

export const SERVICE_WORKS: Record<string, Media[]> = {
  "3D Animation": [
    {
      "type": "image",
      "title": "Apex — Front View",
      "src": "/work/3d-animation/car-render1.png",
      "aspect": "landscape"
    },
    {
      "type": "image",
      "title": "Blue Gaming Mouse",
      "src": "/work/3d-animation/blue-gaming-mouse.webp",
      "aspect": "landscape"
    },
    {
      "type": "image",
      "title": "Apex — Rear Detail",
      "src": "/work/3d-animation/car-render2.webp",
      "aspect": "landscape"
    },
    {
      "type": "image",
      "title": "Red Bull — Red Can",
      "src": "/work/3d-animation/red-bull-can.webp",
      "aspect": "portrait"
    },
    {
      "type": "image",
      "title": "Red Bull — Yellow Can",
      "src": "/work/3d-animation/red-bull-yellow-can.webp",
      "aspect": "portrait"
    },
    {
      "type": "video",
      "title": "3D Animation",
      "src": "/__l5e/assets-v1/1ab28dbe-84c1-473d-a3b3-3c1abc01a3ce/3d-animation-1r_GO-.mp4",
      "aspect": "landscape",
      "drive": "https://drive.google.com/file/d/1r_GO-M7t0GT3Q-k1uFr6mIVd6xOe3Oyk/view?usp=drivesdk",
      "poster": "/__l5e/assets-v1/03837f06-9fa7-4cee-be32-33a32ea9459f/3d-animation-1r_GO--cover.webp"
    },
    {
      "type": "video",
      "title": "3D Animation",
      "src": "/__l5e/assets-v1/eda2c5a3-bec2-4e63-9e47-0453e27f8df2/3d-animation-1Uog8k.mp4",
      "aspect": "portrait",
      "drive": "https://drive.google.com/file/d/1Uog8k3ivqLB0QV2cJtrUS71AQepYtsyh/view?usp=drivesdk",
      "poster": "/__l5e/assets-v1/bd1bb7b8-1bd8-49ed-9067-8bea659b7261/3d-animation-1Uog8k-cover.webp"
    },
    {
      "type": "image",
      "title": "3D Animation Still",
      "src": "/__l5e/assets-v1/f53f769f-db3b-4ed7-838c-a98abe1aad53/3d-animation-1RfwGk.webp",
      "aspect": "portrait",
      "drive": "https://drive.google.com/file/d/1RfwGk49ftwNbI6B6KrSrLz1xi4og_VmG/view?usp=drivesdk"
    },
    {
      "type": "image",
      "title": "3D Animation Render",
      "src": "/__l5e/assets-v1/bfcd6494-7438-48fd-b321-092405a2e73a/3d-nimation-render-1lsuOg.webp",
      "aspect": "landscape",
      "drive": "https://drive.google.com/file/d/1lsuOgqAUChLI1ffZP0EAGfpDB8NM4N38/view?usp=drivesdk"
    },
    {
      "type": "image",
      "title": "Sci-Fi Scope — Front",
      "src": "/__l5e/assets-v1/4c8dc127-aa07-4654-8929-c9b2e6b4ec47/sifi-scope-front-view-1ezRdV.webp",
      "aspect": "landscape",
      "drive": "https://drive.google.com/file/d/1ezRdVqhqfF8dm8suZJ6u_bCjBVP2idvX/view?usp=drivesdk"
    },
    {
      "type": "image",
      "title": "Sci-Fi Scope",
      "src": "/__l5e/assets-v1/af06baa2-5b4b-45b7-9962-ef75e23e78e4/sifi-scope-1uFN98.webp",
      "aspect": "landscape",
      "drive": "https://drive.google.com/file/d/1uFN98ee9a-poEd8j-TDSdh98xL_CJhV3/view?usp=drivesdk"
    }
  ],
  "VFX": [],
  "Motion Graphic": [
    {
      "type": "video",
      "title": "Motion Graphics",
      "src": "/__l5e/assets-v1/e386d2ab-edb8-48d8-991f-a358822a61bd/motion-graphics-1kTai0.mp4",
      "aspect": "landscape",
      "drive": "https://drive.google.com/file/d/1kTai0sHkrfrYu2R6ThXGBLxSsyJ32Es7/view?usp=drivesdk",
      "poster": "/__l5e/assets-v1/bf943248-a67d-4209-a716-30d15fcacfa6/motion-graphics-1kTai0-cover.webp"
    }
  ],
  "Brand Identity": [],
  "Graphic Designing": [
    {
      "type": "image",
      "title": "Gaming Jersey Design",
      "src": "/work/graphic-design/gaming-jersey-design.webp",
      "aspect": "landscape"
    },
    {
      "type": "image",
      "title": "Graphic Edit",
      "src": "/__l5e/assets-v1/4998c4a3-56a4-4026-82f1-de82b86a6e02/graphic-edit-11up7d.webp",
      "aspect": "landscape",
      "drive": "https://drive.google.com/file/d/11up7dbSJjpuKkwZCe95bT51koGGSruaB/view?usp=drivesdk"
    },
    {
      "type": "image",
      "title": "First Light",
      "src": "/work/graphic/firstlight.png",
      "aspect": "landscape"
    },
    {
      "type": "image",
      "title": "Jokki Haveli",
      "src": "/work/graphic/jokkihaveli.png",
      "aspect": "landscape"
    },
    {
      "type": "image",
      "title": "MrBeast Thumbnail",
      "src": "/work/graphic/mrbeast1.png",
      "aspect": "landscape"
    },
    {
      "type": "image",
      "title": "Prime Banner",
      "src": "/work/graphic/prime-banner.png",
      "aspect": "landscape"
    },
    {
      "type": "image",
      "title": "PUBG Poster",
      "src": "/work/graphic/pubg-poster.png",
      "aspect": "portrait"
    },
    {
      "type": "image",
      "title": "X Suit",
      "src": "/work/graphic/xsuit.png",
      "aspect": "landscape"
    }
  ],
  "Video Editing": [
    {
      "type": "video",
      "title": "Video Edit",
      "src": "/__l5e/assets-v1/7150c5cf-07de-48c4-8869-582634a277bc/video-edit-1yNiSS.mp4",
      "aspect": "portrait",
      "drive": "https://drive.google.com/file/d/1yNiSSb8oBIzDBilXRI6AXNZAlc9zrWaC/view?usp=drivesdk",
      "poster": "/__l5e/assets-v1/2471fe98-2e3d-4e97-8c47-6a6677ccb513/video-edit-1yNiSS-cover.webp"
    },
    {
      "type": "video",
      "title": "Video Edit",
      "src": "/__l5e/assets-v1/db2029bd-216a-4c0d-b3b0-98e7da0cca73/video-edit-1GpE9w.mp4",
      "aspect": "portrait",
      "drive": "https://drive.google.com/file/d/1GpE9wRJ7MMO_kL2TShsSlW7GAW2MKw2j/view?usp=drivesdk",
      "poster": "/__l5e/assets-v1/dff0d711-d1df-4492-b7a2-c1e622ac75d3/video-edit-1GpE9w-cover.webp"
    },
    {
      "type": "video",
      "title": "Video Edit",
      "src": "/__l5e/assets-v1/239416f7-202a-4f21-9bb8-26d65a53664f/video-edit-1CZ6Pe.mp4",
      "aspect": "portrait",
      "drive": "https://drive.google.com/file/d/1CZ6Pe6wCfIks56mH_iWWthn88GuDF9Um/view?usp=drivesdk",
      "poster": "/__l5e/assets-v1/d696cd70-ffb9-46ae-97a0-f660f014192a/video-edit-1CZ6Pe-cover.webp"
    },
    {
      "type": "video",
      "title": "Video Edit",
      "src": "/__l5e/assets-v1/f893b26a-a252-4eac-9dee-6309e2d97736/video-edit-1WSK9d.mp4",
      "aspect": "landscape",
      "drive": "https://drive.google.com/file/d/1WSK9dJ1lqdiYBsVycpLFpL_LvAzEiPf4/view?usp=drivesdk",
      "poster": "/__l5e/assets-v1/125d7d7b-ba30-4672-9691-af2c91445626/video-edit-1WSK9d-cover.webp"
    },
    {
      "type": "video",
      "title": "Video Edit",
      "src": "/__l5e/assets-v1/9948375d-8c4e-4af1-a5c8-dd4434d5a99a/video-edit-1xI8nN.mp4",
      "aspect": "portrait",
      "drive": "https://drive.google.com/file/d/1xI8nNRboQT1B34CfydbcDb9yYrtKr2se/view?usp=drivesdk",
      "poster": "/__l5e/assets-v1/22c6544f-f0cc-4caf-9371-e7338b602a78/video-edit-1xI8nN-cover.webp"
    },
    {
      "type": "video",
      "title": "Video Edit",
      "src": "/__l5e/assets-v1/f3c68f8d-57e4-44df-9b0d-a5c41d5d6deb/img-3651-1PvnM-.mp4",
      "aspect": "landscape",
      "drive": "https://drive.google.com/file/d/1PvnM-3DAzOt6ImSnm1j44ZfnmymWKsbT/view?usp=drivesdk",
      "poster": "/__l5e/assets-v1/e9a61d0a-ac29-46dc-a171-a011dbec1cc4/img-3651-1PvnM--cover.webp"
    }
  ],
}
