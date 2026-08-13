---
name: Draft save failure feedback — RFQ forms
description: Both RFQ forms must show a clear "Save failed ✗" state; never show "Saved ✓" on a persistence error
---

**Rule:** A failed draft save must never display a success indicator. Both residential and commercial RFQ forms have a `draftSaveFailed` state (separate from `draftSaved`). On the button: variant="destructive" + "Save failed ✗" text. On success: variant="outline" + "Saved ✓" text. States auto-clear after 2–3 s.

**Why:** The original commercial `handleSaveDraft` catch block called `setDraftSaved(true)` — so a network error or 5xx from the server showed "Saved ✓", silently misleading the user into believing their draft was persisted when it was not.

**How to apply (residential):**
- `rfq-form-residential.tsx` — manual save button only (no server call at this step).
- localStorage failure → `setDraftSaveFailed(true)` → clear after 2 s.
- Both states reset each other when set.

**How to apply (commercial):**
- `rfq-form-commercial.tsx` — `handleSaveDraft` checks `r.ok` after the fetch; if `!r.ok`, throws, which the catch then handles.
- Network errors and non-ok responses both set `draftSaveFailed`.
- The autosave effects (background debounced PUT) do NOT show any UI feedback — only the manual "Save Draft" button does. This is intentional; autosave errors remain silent background retries.
