---
name: Stripe payment integration
description: Architecture decisions and pitfalls for the ProcuraESS Stripe payment + chargeback evidence feature
---

# Stripe Payment Integration

## Webhook verification boundary
Stripe webhooks must be received as raw bytes, verified with the environment-specific signing secret, and processed before returning a success response.

**Why:** Stripe webhook signature verification requires the exact raw request body. Once express.json() parses it, the original bytes are unavailable.

**How to apply:** Preserve raw-body handling before JSON parsing. Reject invalid signatures and return a retryable error when durable payment processing fails.

## Test-first Stripe credential boundary
Use separate backend-only Replit Secrets for test and live Stripe API/webhook credentials. Test mode is the default development state; never fall back from missing live credentials to test credentials.

**Why:** A mix-up can expose test payments in production or process live webhooks with the wrong signing key.

**How to apply:** Configure and validate test keys first. Add live credentials only during an explicit go-live task after a separate production webhook has been registered and verified.

## Exactly-one-payment and evidence invariant
One ProcuraESS RFQ can receive only one retained payment. Duplicate distinct charges must be refunded; retries of the same Stripe payment must be idempotent. Payment evidence is append-only and tied to Stripe event IDs.

**Why:** Webhooks are at-least-once and checkout requests may race. Audit evidence must remain trustworthy during disputes.

**How to apply:** Make crediting atomic with the RFQ state. Distinguish a retry of the already-paid payment from a different charge, and never grant fulfilment from browser redirects.

## Manual webhook configuration
Stripe Dashboard webhook endpoints remain an explicit operational step. The signing secret in Replit must belong to the exact endpoint and mode (test or live) being configured.

**Why:** The Stripe account connection does not safely replace endpoint-specific signing-secret management, and development URLs must not be mistaken for production URLs.

**How to apply:** Register the required event set in the correct Stripe mode, store its endpoint-specific signing secret as the matching Replit Secret, and prove a signed delivery before activation.
