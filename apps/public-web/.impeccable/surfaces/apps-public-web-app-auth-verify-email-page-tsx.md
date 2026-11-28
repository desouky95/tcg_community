---
version: 1
slug: "apps-public-web-app-auth-verify-email-page-tsx"
primary_target: "apps/public-web/app/(auth)/verify-email/page.tsx"
related_targets: ["apps/public-web/app/(auth)/verify-email/verify-email-form.tsx"]
---

# Signup email verification

The shopper confirms ownership from an emailed link or requests a replacement. The page uses the language of the message or storefront preference.

## Direction contract

**Thesis** — The page has one action for the current verification state.

**Own-world** — Extend the existing storefront authentication shell and its shared control styles.

**Story** — Signup tells the shopper whether a link was sent. The inbox link opens an explicit confirmation. An expired link reveals the resend form. The shopper can continue to sign in.

**First viewport** — The auth shell presents a centered title, a short instruction, one form or confirmation button, and a sign-in link. Arabic content reads right to left.

**Form** — A narrow extension of the existing auth pages using shared fields, buttons, and layout.

**Finish** — unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
