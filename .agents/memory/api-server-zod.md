---
name: API server zod import rule
description: Never import zod directly in api-server route files; use @workspace/api-zod schemas instead.
---

The API server bundles with esbuild. `zod` is not listed as a direct dependency of `artifacts/api-server` — it's only a transitive dep via `@workspace/api-zod`.

**Rule:** In any file under `artifacts/api-server/src/`, never write:
```typescript
import { z } from "zod";
import { z } from "zod/v4";
```

**Instead:** Use the generated schemas from `@workspace/api-zod`:
```typescript
import { CreateQuoteBody, UpdateQuoteBody, ... } from "@workspace/api-zod";
```

If you need a schema that doesn't exist in the generated file yet, add it to the OpenAPI spec and re-run codegen (then apply the zod patch).

**Why:** esbuild resolves `zod` from the package's own `node_modules`, which doesn't have it. Using `@workspace/api-zod` works because that whole package is bundled as a unit and esbuild finds zod inside it.
