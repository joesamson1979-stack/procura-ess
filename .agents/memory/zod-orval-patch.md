---
name: Zod/Orval codegen patch
description: After every `pnpm --filter @workspace/api-spec run codegen` run, two sed patches must be applied to the generated zod file before builds pass.
---

Orval v8 emits `zod.int()` and `zod.email()` which do not exist in zod v3/v4.

**After every codegen run**, apply these two patches:

```bash
sed -i 's/zod\.int()/zod.number().int()/g' lib/api-zod/src/generated/api.ts
sed -i 's/zod\.email()/zod.string().email()/g' lib/api-zod/src/generated/api.ts
```

Then verify with:
```bash
grep -c "zod\.int()\|zod\.email()" lib/api-zod/src/generated/api.ts
# Should output: 0
```

**Why:** The codegen config uses Orval's zod transformer which targets an API that doesn't match zod v3's actual method names. Fixing the orval config would require ejecting from the managed codegen setup.

**How to apply:** Always run patches immediately after codegen, before running typecheck or any build. The CI equivalent would be a post-codegen script hook.
