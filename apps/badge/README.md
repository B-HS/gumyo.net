# Badge generator
<section>
<img src="https://badge-orcin.vercel.app/api/image?width=250&height=50&text=Typescript&font=JetBrains+Mono&fontSize=32&fontWeight=600&color=%23ffffff&backgroundColor=%23007aFF&icon=ts&iconSize=28&tailwind=rounded+gap-2+antialiased+tracking-tighter&_t=1770529130628" height="25px" width="125px" alt="Typescript" />
<img src="https://badge-orcin.vercel.app/api/image?width=250&height=50&text=JavaScript&font=JetBrains+Mono&fontSize=32&fontWeight=600&color=%23ffffff&backgroundColor=%23EC0&icon=js&iconSize=28&tailwind=rounded+gap-2+antialiased+tracking-tighter&_t=1770529214283" height="25px" width="125px" alt="Javascript" />
  </section>
<section>
<img src="https://badge-orcin.vercel.app/api/image?width=150&height=50&text=React&font=JetBrains+Mono&fontSize=32&fontWeight=600&color=%23000000&backgroundColor=%23AEF&icon=react&iconSize=28&tailwind=rounded+gap-2+antialiased+tracking-tighter&_t=1770529346781" height="25px" width="75px" alt="React" />
<img src="https://badge-orcin.vercel.app/api/image?width=150&height=50&text=Svelte&font=JetBrains+Mono&fontSize=32&fontWeight=600&color=%23000000&backgroundColor=%23FCC&icon=svelte&iconSize=28&tailwind=rounded+antialiased+tracking-tighter&_t=1770529413032" height="25px" width="75px" alt="Svelte" />
<img src="https://badge-orcin.vercel.app/api/image?width=150&height=50&text=Next&font=JetBrains+Mono&fontSize=32&fontWeight=600&color=%23ffffff&backgroundColor=%23777&icon=next&iconSize=28&tailwind=rounded+antialiased+tracking-tighter+gap-2&_t=1770529493774" height="25px" width="75px" alt="Nextjs" />
<img src="https://badge-orcin.vercel.app/api/image?width=150&height=50&text=Hono&font=JetBrains+Mono&fontSize=32&fontWeight=600&color=%23ffffff&backgroundColor=%23C55&iconUrl=https%3A%2F%2Fhono.dev%2Ffavicon.ico&iconSize=32&tailwind=rounded+antialiased+tracking-tighter+gap-2&_t=1770529563098" height="25px" width="75px" alt="Honojs" />
</section>


##### Generate your badge with tailwind or css !
- https://badge-orcin.vercel.app/


##### Development
- This is `apps/badge` of the `B-HS/gumyo.net` monorepo. Status and remaining work: [docs/HANDOFF.md](../../docs/HANDOFF.md) (Korean).
- Run `bun install` once at the repository root.
- Dev server: `bun run --cwd apps/badge dev` (http://localhost:3000). Tests: `bun run --cwd apps/badge test`
- `build` makes only the CSS and browser scripts in `public/`. `vercel-build` makes the whole deployment in `.vercel/output`.
- Optional environment variables for the image cache: `CACHE_MAX_SIZE` (bytes), `CACHE_MAX_ITEMS`
- The page is Hono JSX styled with the `.sp-*` classes of `@sharpening/css`. To add an icon, put `<name>.svg` in `public/icon` and add it to `utils/icon-options.ts`.
