# Decision 0002: Send a Call pays at checkout, ships as a Shopify order on claim, and turns into store credit after 90 days

Status: accepted
Date: 2026-12-09

## Context

The owner's rules (2026-12-08):
- The sender picks the pieces, and pays. (Until 2026-12-10 the sender also picked each colour; the owner then moved the colour to the receiver.)
- The receiver gets the link by text and picks each piece's colour and size, and the address.
- One reminder email goes to the receiver after 48 hours, and one email to the sender on day 75.
- At day 90 the full amount becomes store credit that never expires. There are no cash refunds.

The sender never knows the receiver's address, and the owner ships from Shopify.

## Decision

- **Payment.** Each gift box has a "Send a Call" variant that is not a physical product, so checkout asks for no address. The cart line carries the Call id as the hidden `_call` property. Shopify's orders/paid webhook (`/api/shopify/orders-paid`, signed with `SHOPIFY_WEBHOOK_SECRET`) moves the Call from pending to sent in one conditional update, then sends the link.
- **Link tokens.** These are no longer random. Each token is an HMAC of the Call id under `CALL_LINK_SECRET`, so the link can be rebuilt for the 48-hour reminder without being stored. Only its SHA-256 hash is stored, as in 0001, so a leaked row still cannot open a gift. Store credit codes are built the same way.
- **Claim.** A claim is one conditional update that also requires `expires_at > now`. It then makes a $0 Shopify order (draft order, 100% discount, completed) with the chosen variants and the receiver's address, so the pieces appear in Shopify's list to ship and leave stock. The order is tried once. If it fails, the owner email says to create it by hand.
- **Daily job.** `/api/cron/calls`, through Vercel Cron with `CRON_SECRET`, does the following, recording each step so reruns change nothing:
  - retries undelivered links,
  - sends the 48-hour reminder and the day-75 sender email,
  - at day 90, expires the Call, creates a Shopify gift card with no expiry date, and emails the sender the code,
  - resends failed owner emails.
- **Delivery.** The link goes by text through Twilio. Until Twilio is set up, it goes by email. A text that fails is retried as a text, never switched to email, so nobody gets the link twice.

## Options considered

- Store a random token encrypted for reminders: rejected, as it needs a second key and more code for the same result.
- Keep the owner email as the only shipping record: rejected, because stock never moved and the owner retyped every order.
- Refund unclaimed Calls through Shopify: rejected by the owner's rule.
- An hourly job: not possible on every Vercel plan. Daily means the 48-hour reminder goes out between 48 and 72 hours, which the owner called a nudge, not a deadline.

## Consequences

- The receiver's colours are saved with the claim (`claim.colorways`, next to `claim.sizes`), so no database change was needed. Gifts sent before 2026-12-10 still carry the sender's colour on each piece, and those ship in it.

- Changing `CALL_LINK_SECRET` breaks every open link and changes every future credit code. Set it once.
- The Shopify Admin API needs an app made in Shopify's Dev Dashboard and installed on the store, with the scopes `read_products`, `read_orders`, `write_draft_orders` and `write_gift_cards`. Since January 2026 Shopify no longer issues permanent tokens to new store apps. The site trades the app's `SHOPIFY_CLIENT_ID` and `SHOPIFY_CLIENT_SECRET` for a token that lasts about 24 hours, renews it before it runs out, and asks again once if Shopify rejects it.
- The day-75 email asks the sender to email support to resend or redirect, until a sender page exists.
