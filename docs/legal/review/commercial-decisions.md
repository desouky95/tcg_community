# Commercial decisions required before approving Terms

**Internal working document — not customer-facing.** The approved business decisions below record the owner's answers and batch approval on 2026-12-01. They are intended operating rules, not evidence of implemented functionality or counsel approval. Public policy drafts still require reconciliation in both languages before publication.

## Approved business answers — 2026-12-01

The owner answered the individual questions and then approved all proposed answers to questions 33–59 with “Approve all”. The same approval accepted leaving evidence-dependent items pending verification. Later answers supersede earlier answers: the InstaPay deadline is two hours, shipping is one nationwide rate, and faulty-product remedies include both replacement and refund.

| Area | Approved answer |
|---|---|
| Business identity | Next Pull is not registered and has multiple owners. Owner names are deferred. Do not describe it as a registered company. |
| Website and contacts | `next-pull.com`; `help@next-pull.com` for customer support, privacy requests, returns, payments, legal notices, account/security issues, delivery, community reports and rights complaints. Domain/email operation still needs verification. |
| Business model | Own-stock sales at launch. User-to-user swaps are planned for later and unavailable at launch. |
| Age policy | The owner's intended policy has no age restriction. Minors' eligibility and necessary safeguards remain subject to legal review. |
| Payments | Cash on delivery and InstaPay at launch. InstaPay payment is due within two hours of ordering; unpaid orders then receive manual review, not automatic cancellation. |
| InstaPay verification | Check both the customer's receipt and the incoming transfer. Customers email the receipt and order number to support; request only necessary transaction details, never banking passwords or OTPs. |
| Confirmation | Confirm InstaPay orders after payment verification and cash-on-delivery orders after manual review. Send confirmation and tracking by email. Legal contract-formation wording and actual implementation still need review. |
| Shipping | Aramex initially, across all Egypt, at EGP 140 per order until courier integration. Estimated delivery is 3–5 working days after confirmation. The proposed working-day definition is Sunday–Thursday excluding Egyptian public holidays; verify Aramex's calendar before publishing it. |
| Failed delivery | No second delivery attempt. Refund the full prepaid amount, including shipping, after failed delivery. |
| Refunds | Refund through InstaPay within two working days of approval. If the customer cannot receive InstaPay, agree an alternative transfer method; InstaPay access is not a condition of receiving a refund. |
| Return requests | Email support with the order number, reason and relevant photos. The owner's original preference was faulty-product-only returns; the approved batch leaves mandatory rights and change-of-mind wording to counsel, without publishing a blanket exclusion. |
| Faulty-product remedies | The customer may choose replacement or refund, subject to return and inspection. Next Pull pays return shipping and arranges Aramex collection. Complete inspection within 3–5 working days of receipt. |
| Return destination | Supply the address privately when arranging collection. The actual destination remains to be confirmed internally. |
| Replacement handling | Next Pull pays replacement delivery charges. If a replacement is unavailable, issue a full refund through InstaPay within two working days of approval. |
| Product problems | Faulty, damaged, incorrect, counterfeit or materially misdescribed products qualify for review. |
| Rejected return claim | Email findings and supporting photos. Allow the customer to dispute the decision through support before arranging next steps. |
| Cancellation | Before dispatch, allow cancellation through support and refund prepaid orders in full within two working days of approval. After dispatch and for change-of-mind returns, apply legally required rights; final wording remains with counsel. |
| Lost/damaged parcel | Next Pull handles the Aramex claim; offer replacement or full refund after investigation. |
| Address changes | Allow changes through support before dispatch. After dispatch, handle requests individually without guaranteeing changes. |
| Unavailable stock | Notify the customer and offer partial fulfillment only with their agreement, or cancellation/refund. No substitutions without consent. |
| Product descriptions | Disclose sealed/opened condition, known defects and grading status. Do not claim independent authentication unless performed. |
| Randomized sealed products | Where sold, explain variable contents and guarantee no particular card or value. Publish odds only when supported by the manufacturer. This does not establish the actual launch inventory. |
| Digital items | No digital products or NFTs at launch. |
| Pre-orders | Disabled until release estimates, allocation, payment and cancellation rules are defined. Coming-soon products remain unavailable for purchase. This decision is not confirmation that configuration enforces it. |
| Pricing | Display EGP prices, applicable taxes and the EGP 140 shipping fee before ordering. Add no undisclosed charges afterward. Actual tax treatment and invoicing remain pending. |
| Payment exceptions | Manually review late, duplicate or unmatched InstaPay payments and contact the customer to reconcile. Refund confirmed duplicates or payments for cancelled orders within two working days of approval. |
| Guest support | Accept requests using the order email address and order number. Verify identity before disclosing or changing sensitive details. |
| Support response | Target an initial response within two working days; this is not a resolution deadline. |
| Future swaps | Publish swap-specific terms and safeguards before enabling user-to-user swaps. |
| Community and restrictions | Accept reports through support, review manually and prioritize safety issues. Explain restrictions where appropriate, allow email appeals and preserve support for open orders. |
| Content and intellectual property | Use user content only as needed to operate the service; unrelated advertising use requires permission. Use owned, licensed or otherwise authorized product images. Handle rights complaints through support. |
| Marketing | Transactional emails only at launch. Before marketing, implement separate optional opt-in and unsubscribe processes. |
| Privacy requests | Receive requests through support, verify account control and acknowledge within two working days. Complete requests within the legally applicable period; do not promise immediate deletion from all systems or backups. |
| Optional tracking | No optional analytics/advertising tracking at launch unless separately inventoried, reviewed and given required consent controls. Verify production behavior before making public claims. |
| Policy changes | Date and archive versions, email affected customers about material changes and obtain renewed acceptance where required. Verify notifications and acceptance recording before claiming they work. |

## Items expressly left pending

- Owner identities, legal address, registration and tax status; actual return destination.
- Actual invoice process and tax treatment.
- Live providers, entities, subprocessors, data categories/recipients, countries and transfer arrangements for hosting, databases, storage, email, payments, couriers and other services.
- Specific retention periods, backup lifecycle, cross-service deletion, legal holds, privacy-request workflow and export coverage/cleanup.
- Production cookies/storage, optional tracking, social-login providers/scopes, account verification, security practices and privacy incident handling.
- Operational implementation of the approved promises, including delivery calendar, email delivery, payment handling, refunds, collection, support staffing and policy acceptance/version logging.
- Counsel review of minors' eligibility, consumer rights and exceptions, lawful bases, international transfers, governing law/forum, dispute process, controlling language and final bilingual wording.

Approval of the decisions does not close these evidence-dependent items, establish counsel approval, or authorize publication of incomplete policies. No production behavior was verified as part of recording the approval.

## Original evidence and review checklist

The following table preserves the earlier audit context. Its statements about missing business decisions are superseded by the approval record above; technical observations are historical and require current verification.

| Decision | Evidence/constraint | Decision owner | Required decision |
|---|---|---|---|
| Operator and seller identity | Legal name, legal form, registration, address and contact absent from supplied repository evidence. Consumer distance-sale disclosures require supplier identity details. | Business leadership + Egyptian counsel | Confirm entity, commercial registration, address, tax details and support/legal contacts; identify seller of record per transaction. |
| Platform role | Code supports Medusa shop sales plus Adonis community swaps; whether third-party sellers transact is unknown. | Business leadership + counsel | State if Next Pull sells its own stock, hosts third-party sellers, facilitates peer trades, or combinations; allocate responsibility accurately. |
| Account age/eligibility | No age field or gate found; Child Law defines child under 18, but independent capacity requires legal analysis. | Product + Egyptian child/privacy counsel | Choose intended audience, age threshold by feature, guardian consent and safety model. |
| Signup/verification | Email/mobile/password and OAuth flows exist; OTP routes point to disabled handler; email verification not evidenced. | Product/engineering | Confirm available methods and whether user must verify email/mobile. Terms must describe the live behavior only. |
| Guest orders | Guest checkout captures email, recipient name, phone and address. Guest order lookup/access process unclear. | Commerce/product | Decide guest confirmation, support verification, order access and account linking. |
| Product condition/authenticity | Catalogue and individual card sales exist; no independent authentication/grading process established. | Inventory/marketplace operations | Adopt condition grades, seller claims/evidence, counterfeit workflow, return inspection and use of grading-company marks. |
| Sealed randomized products | No confirmed inventory classification/pull-odds feature in evidence. | Commerce + counsel | Confirm whether sealed booster/packs are sold; source/accuracy of odds; listing language and handling for tampered/opened items. |
| Missing-list products | Backend workflow creates individual card variants with inventory and EGP prices; card purchase supported. | Commerce | Confirm listing accuracy/stock, substitutions, partial fulfillment and cancellation for unavailable individual cards. |
| Collection records/digital ownership | Collection progress exists; digital collectible/NFT/ownership transfer not evidenced. | Product | Confirm digital items are not offered. If intended later, create separate legal/product review before launch. |
| Orders and contract formation | Checkout creates/places orders; precise acceptance event/confirmation/version logging not established. | Commerce + engineering + counsel | Select order acceptance point, review/correction flow, confirmation contents, order cancellation conditions and durable evidence. |
| Payment | Custom offline InstaPay provider in EGP configured; live methods and manual reconciliation unknown. | Finance + commerce | Confirm methods, payment window, reconciliation, duplicate/late payment, failed payment, refunds, fees and provider details. |
| Shipping | Address/fulfillment selection exists; courier, geography, charges, estimates, tracking and damage process unknown. | Operations | Set service locations, courier, delivery estimates/charges, tracking, address changes, missed delivery, loss/damage escalation. |
| Returns/refunds/warranty | No workflow or commercial period in source. Statutory rights cannot be waived; Consumer Law consolidation/amendments need counsel. | Commerce/support + counsel | Decide additional commercial benefits beyond law; confirm procedure, return cost, destination, payment-specific refund handling, exchange and warranty terms. Do not invent statutory exceptions. |
| Pre-orders | Catalog supports product availability labels; “Coming Soon” is blocked from purchase. Active pre-order flow and terms not evidenced. | Commerce + counsel | Confirm if pre-orders are purchasable, release estimates, allocation, deposits/balance, supplier delay, cancellation/refund and unavailability remedies. |
| Swaps | Deal supports postal/in-person types, accept, tracking/photo and receipt/QR states. No guarantee, escrow, insurance or adjudication evidenced. | Community/product + counsel | Decide whether platform merely facilitates, what support/mediation exists, participant eligibility, safe meeting guidance, shipping loss and dispute handling. |
| User content license | Profiles, reviews, messages, swap content and media exist; no terms license/retention. | Product + counsel | Approve narrow operational license, deletion effect, sublicensing to infrastructure providers, publicity use (default no unrelated use), retention and content-removal process. |
| Moderation/suspension | Policy surfaces exist, but reporting/appeals/moderation service not established. | Trust/community operations | Define report channel, urgent safety handling, review, appeal, enforcement grounds, notice and open transaction treatment. Avoid service promises until staffed. |
| Intellectual property process | Card images/brands and CMS media present; ownership/source and rights notice process unknown. | Brand + counsel | Confirm owned/licensed images, publisher mark usage, user upload rights, counterfeit review and notice/takedown contact/process. |
| Governing law/forum | Egypt-primary market; legal entity/forum not specified. | Egyptian counsel | Approve governing law, competent forum, consumer complaint path, language precedence and whether any dispute process is appropriate. No arbitration waiver by default. |
| Terms changes/acceptance evidence | No verified change-notice/re-consent process or accepted-version log. | Product/engineering + counsel | Decide clickwrap/checkout acceptance, version archive, logging, notices, timing and reacceptance triggers. |
| Liability language | No established entity or tested legal allocation. Statutory consumer rights must remain. | Egyptian counsel | Draft any disclaimer/cap/indemnity to fit Egyptian law; no cap inserted in current Terms draft. |

## Prioritized sign-off

Before publication: reconcile the approved decisions into both language drafts, resolve the pending evidence and legal items above, and verify the actual operational flows. Counsel must approve both language versions and checkout presentation. Keep unresolved placeholders and publication gates until their underlying requirements are satisfied.
