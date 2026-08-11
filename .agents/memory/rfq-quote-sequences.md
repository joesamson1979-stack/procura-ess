---
name: RFQ and quote number sequences
description: Both RFQ numbers and quote numbers use Postgres sequences for atomic, concurrency-safe unique number generation.
---

## Sequences

- `rfq_number_seq` — used for RFQ numbers, format: `RFQ-YYYY-NNNN`
- `quote_number_seq` — used for quote numbers, format: `QT-YYYY-NNNN`

Both are created idempotently at server startup via:
```sql
CREATE SEQUENCE IF NOT EXISTS rfq_number_seq START 1 INCREMENT 1
```

## Usage pattern

```typescript
const [{ seqVal }] = await db.execute<{ seqVal: string }>(
  sql`SELECT nextval('rfq_number_seq') AS "seqVal"`
);
const seq = String(seqVal).padStart(4, "0");
const year = new Date().getFullYear();
const rfqNumber = `RFQ-${year}-${seq}`;
```

**Why:** The previous COUNT-based approach was not atomic — two concurrent inserts could read the same count and generate duplicate numbers. `nextval()` is guaranteed unique per call even under concurrency.

**Note:** The sequence is global (not per-year), so numbers like `RFQ-2027-0005` follow `RFQ-2026-0004`. This is intentional and acceptable for low-volume B2B procurement.

**The UNIQUE constraint** on `rfqs.rfq_number` and `quotes.quote_number` still exists as a database-level safety net.
