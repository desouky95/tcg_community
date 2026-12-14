---
target: review snow theme
total_score: 13
max_score: 24
na_heuristics: 1,6,9,10
p0_count: 0
p1_count: 3
target_identity: "file:/Users/ismailmoustafa/Documents/work/next_pull/tcg_community/packages/ui-web/src/components/patterns/seasonal-banner/index.tsx"
target_fingerprint: "sha256:61aa15082bbc3ede8e70edae11559ca84e48068449bf833e94fa2d824f7f7dcd"
target_path: /Users/ismailmoustafa/Documents/work/next_pull/tcg_community/packages/ui-web/src/components/patterns/seasonal-banner/index.tsx
timestamp: 2026-12-14T17-26-34Z
slug: onents-patterns-seasonal-banner-index-tsx-e52388c2
---
# Critique: seasonal theme (garland + snow + holiday logo)

Method: dual-agent (A: design review · B: detector + browser)

## Design Health Score
| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of System Status | n/a | Decorative; no system state |
| 2 | Match System / Real World | 3 | Garland + hat read instantly as Christmas |
| 3 | User Control and Freedom | 1 | No way to pause/dismiss snow; reduced-motion read only at mount |
| 4 | Consistency and Standards | 2 | Two untokenized reds (#ff5a4e bulb, #E2353B hat); logo leaves one-colour rule |
| 5 | Error Prevention | 3 | Blank message, missing logo/dark logo, Strapi down all degrade safely; no auto-expiry |
| 6 | Recognition Rather Than Recall | n/a | No decisions added |
| 7 | Flexibility and Efficiency | 2 | One global switch; snow can't be scoped off shop/account/checkout |
| 8 | Aesthetic and Minimalist Design | 2 | Garland restrained; snow reads as grey dust on paper, competes with hero slider |
| 9 | Error Recovery | n/a | Decorative |
| 10 | Help and Documentation | n/a | Decorative |
| **Total** | | **13/24** | **Acceptable (54%)** |

## Design Specificity
~60% authored (navy garland, brand-token bulbs, lime sparks, hat on card fan) / ~40% template (full-viewport generic snow, synchronized pulse). Detector: 1 advisory (#ff5a4e, intentional, false positive). Browser detector: 4 findings per page, none in seasonal elements.

## Priority Issues
1. [P1] Snow reads as grey dust on paper pages (/shop, /account, /checkout). snowfall.tsx drop-shadow filter + white sprites on #FCFBF9. Fix: scope snow to the homepage hero / dark surfaces; drop the shadow. (animate / quieter)
2. [P1] Snow runs on transactional routes incl. /checkout (under (shared-layout)). Fix: garland everywhere, snow only on homepage (or exclude checkout/account). (distill)
3. [P1] Mobile/battery cost: full-viewport canvas at DPR 2 redrawn every frame + CSS drop-shadow filter + parent mask-image; top ~150px drawn behind opaque z-50 header. Fix: DPR 1, bake shadow into sprite, start canvas below header / size to hero. (optimize)
4. [P2] Garland twinkle is mechanical: two layers in strict antiphase on 2.8s. Fix: 3-4 layers with prime-ish durations/offsets, min opacity ~0.55. (animate)
5. [P2] Accessibility/i18n gaps: reduced-motion not live (no matchMedia listener); no pause control; English fallback rendered in dir=rtl when message_ar blank. Fix: listen for change; dir follows chosen text; consider pause. (harden)

## Persona Red Flags
- Casey (mobile): DPR-2 full-viewport canvas + filter + slider = heat/jank risk; garland adds 18px above a 127px header.
- Sam (a11y): reduced-motion toggle mid-session ignored; no pause for auto-moving snow.
- Riley (stress): no publish window (snow in February); English message in RTL flips punctuation; dark mode navy strip merges with dark header; header height jumps ~9px with holiday logo.

## Minor Observations
- Holiday logo served as 640px PNGs; both light+dark images download. Prefer SVG/hardcoded asset or single swap.
- Spark size-3 slightly heavy vs 13px text; garland wire faint at DPR 1.
- Add a seasonal red token shared by bulb and hat.

## Questions to Consider
- Should snow fall on a product grid and checkout at all, or only on the hero ("single memorable moment")?
- Could the festive motion come from the brand itself (drifting lime sparks / falling cards) rather than generic snow?
- Should this become a general seasonal system (Ramadan, Eid) for an Egyptian market?
