---
name: Zod/Orval codegen patch
description: After every API codegen run, restore the generated Zod v3 compatibility shim before library typechecks.
---

Orval v8 emits `zod.int()`, `zod.email()`, and `zod.url()` convenience helpers which do not exist in the workspace's Zod v3.

**After every codegen run**, restore the small local compatibility wrapper at
the top of `lib/api-zod/src/generated/api.ts`: rename the import to `zodBase`
and expose a local `zod` object with v3-backed `int`, `email`, and `url`
helpers. The generated schemas can then remain unmodified.

**Why:** The codegen config uses Orval's zod transformer which targets an API that doesn't match zod v3's actual method names. Fixing the orval config would require ejecting from the managed codegen setup.

**How to apply:** Restore the wrapper immediately after codegen, then run the
workspace library typecheck before any application build. The CI equivalent
would be a post-codegen hook.
