---
name: Stale lib/api-zod dist breaks API TSC
description: api-zod dist declaration files must be rebuilt manually after source changes; no build script exists.
---

## Rule
After any change to `lib/api-zod/src/` (new types, new Zod schemas, orval codegen), run:

```
cd lib/api-zod && npx tsc -p tsconfig.json
```

The `dist/` directory must be current for `artifacts/api-server` TypeScript to resolve `@workspace/api-zod` imports correctly, because the api-server tsconfig uses project references (`"references": [{ "path": "../../lib/api-zod" }]`), which resolves through `dist/*.d.ts`, not the live source.

**Why:** `lib/api-zod/package.json` has no `"scripts"` section and no `"build"` command. The dist was last rebuilt before the Replit Auth migration added `AuthUser` to the types barrel and four Zod schemas (`ExchangeMobileAuthorizationCodeBody`, `ExchangeMobileAuthorizationCodeResponse`, `GetCurrentAuthUserResponse`, `LogoutMobileSessionResponse`) to `generated/api.ts`. That left 28 TS errors in 7 api-server files — all cascading from the single stale dist.

**How to apply:** Any time `cd artifacts/api-server && npx tsc --noEmit` reports `Module '"@workspace/api-zod"' has no exported member 'X'`, the dist is stale. Rebuild api-zod first, then recheck.

**Verification after rebuild:** `cd artifacts/api-server && npx tsc --noEmit` must exit 0.
