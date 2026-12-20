# Design system practices and reference sources

Scope and safety: the designs and snippets explain engineering choices; they do not grant execution authority. Implement and verify the requested work within the user's current scope and actual permissions. Inspect effects before running checks, preserve existing work, and avoid deletion, data loss, secret exposure or service disruption. Distinguish actual observations from unexecuted checks.

Reviewed: 2026-11-30. Inspect current sources and the actual product when executing this skill.
The material here is original synthesis. Public references have different scopes and licenses.

## Reference selection

| Reference family | Useful evidence | Boundary |
| --- | --- | --- |
| Stripe | Public components, layout patterns, and interaction conventions | Dashboard SDK constraints are host-specific |
| OpenAI / ChatGPT | Public UI guidelines, Apps SDK UI tokens/components | Host requirements do not define every standalone web product |
| Anthropic / Claude | Published design/brand skills and inspected product references | Corporate brand guidance is not a complete Claude product design system |
| Meta | Public design resources and specific interface references | Horizon spatial guidance is not automatically a web-interface rule |
| Dribbble | Explicit shots for exploration of composition and visual direction | A gallery is not a system specification or proof of usable interaction |

Select one primary direction, record two or three concrete observations, and adapt them into
the product's own language. A preference for several references does not require combining every style.
Check assets and package licenses before reuse; no logos or proprietary assets are bundled here.

## Foundations and component decisions

- Separate semantic intent from literal values: surface, text, border, action, feedback, focus.
- Keep a small deliberate type hierarchy and a consistent spacing rhythm.
- Make density a conscious choice appropriate to content and frequency of use.
- Design state combinations that can occur in the product, including loading and failure.
- Favor a representative page plus component specimens over a disconnected collection of swatches.
- Verify realistic labels, empty data, long strings and narrow viewports when implementing components; identify any missing runtime checks.
- Preserve the existing renderer: shared tokens can serve React, HTML, ERB, or Hotwire.

Example semantic roles: color-canvas, color-surface, color-text-primary, color-text-secondary,
color-action, color-danger, color-border, color-focus, space-control-gap, radius-control.
These names illustrate original project conventions; they do not claim another brand's token schema.

## Primary design references

1. [Stripe UI components](https://docs.stripe.com/stripe-apps/components)
   — Public component purposes and layout/interaction building blocks.
2. [OpenAI UI guidelines](https://developers.openai.com/plugins/concepts/ui-guidelines)
   — Layout, hierarchy, host consistency, and accessibility for ChatGPT integrations.
3. [OpenAI Apps SDK UI](https://github.com/openai/apps-sdk-ui)
   — Public tokens and React component implementation. The repository declares MIT.
   Verify current package prerequisites before reuse; a visual reference is not a dependency decision.
4. [Anthropic frontend-design skill](https://github.com/anthropics/skills/blob/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/frontend-design/SKILL.md)
   — Reviewed 2026-12-19 (Apache-2.0). The brief and rendered critique informed the subject-specific layout check. The departure example is original. Existing product conventions take precedence over aesthetic preferences.
5. [Anthropic brand-guidelines skill](https://github.com/anthropics/skills/blob/main/skills/brand-guidelines/SKILL.md)
   — Explicitly scoped corporate brand guidance, not an assumed full Claude UI token inventory.
   Both Anthropic skills point to their LICENSE.txt; verify it before copying substantial material.
6. [Design at Meta: tools](https://www.meta.com/design-at-meta/tools/)
   — Public design resources, prototyping tools, and links to product-specific guidance.
7. [W3C WCAG 2.2 Quick Reference](https://www.w3.org/WAI/WCAG22/quickref/)
   — Select criteria relevant to the interface, target level, and states being delivered.
8. [WAI-ARIA Authoring Practices patterns](https://www.w3.org/WAI/ARIA/apg/patterns/)
   — Interaction and semantic contracts for widgets such as dialogs, tabs, and comboboxes.

## Targeted accessibility references

- [Contrast minimum](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html):
  AA text thresholds are 4.5:1, or 3:1 for qualifying large text, with documented exceptions.
  Measure actual foreground/background pairs; do not judge compliance by visual impression alone.
- [Reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html):
  Check vertical content at 320 CSS pixels without losing information/functionality; some
  inherently two-dimensional content has exceptions. This is a validation case, not a fixed layout width.
- [Target size minimum](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html):
  WCAG 2.2 AA covers 24 by 24 CSS pixels with specified spacing and other exceptions.
  Treat that as a minimum criterion, not the ideal size for every control.
- [Modal dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/):
  Verify focus placement, contained tab sequence, closing and logical focus restoration for an implemented dialog, or identify the missing browser evidence.

## Inspiration gallery

[Dribbble: design system](https://dribbble.com/tags/design-system) provides discovery, not a
single authoritative system. Open and cite specific shots when using them; evaluate the
missing interaction states and responsive behavior independently. Do not copy protected assets.
