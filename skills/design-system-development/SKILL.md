---
name: design-system-development
description: Create, evolve, and implement web design systems from real visual references and existing product constraints. Use for semantic tokens, typography, spacing, density, component variants/states, UI consistency, accessible interactions, responsive layouts, and visual validation. Exclude backend-only work, isolated image generation, brand-logo cloning, and minor copy edits. Support React, HTML, ERB, Hotwire, or the existing stack without imposing a framework.
---

# Design System Development

Create a coherent visual and interaction language that serves the product's actual tasks.
Respond in the user's language and preserve established constraints and brand decisions.
Scale the work to the request: a component change need not redesign the entire product.

## Establish the brief and environment

1. Identify the audience, primary tasks, content density, devices, and requested deliverable.
2. Inspect existing tokens, components, styles, interaction primitives, and representative screens.
3. Identify the actual rendering stack, browser/host restrictions, and package versions.
4. Preserve existing behavior and compatible components unless the brief calls for replacing them.
5. Identify which visual choices are settled and which are still open.
6. Resolve routine choices from the brief; ask only when a missing decision materially changes the work.

Read [practices and reference sources](references/practices.md) for relevant guidance.
Choose a small set of references appropriate to the task rather than researching every brand each time.

## Ground the visual direction in evidence

- Consider Stripe, OpenAI/ChatGPT, Anthropic/Claude, and Meta as reference candidates when useful.
- Inspect actual public pages, component documentation, or supplied screenshots before describing their appearance.
- Record the reference URL or artifact and the particular hierarchy, density, spacing, or interaction being studied.
- Distinguish a public component library, brand identity guide, product screenshot, and inspiration gallery.
- Use Dribbble to explore specific visual directions; a shot does not establish complete behavior or accessibility.
- Choose one coherent direction and adapt selected principles to the current product.
- Preserve existing identity rather than blending unrelated brand signatures into one interface.
- Create original tokens and compositions; references do not authorize copying logos, marks, fonts, or assets.
- Do not assert proprietary token values or internal design rules from memory.
- If a source cannot be visually inspected, label conclusions as limited instead of inventing observations.

Summarize the direction in a few concrete choices: typography, density, surfaces, emphasis, and motion.
Avoid abstract adjectives without corresponding implementation choices.

## Define foundations and semantic tokens

1. Inventory existing values before adding new ones.
2. Separate primitive values from semantic roles and component-specific tokens when useful.
3. Define roles such as canvas, surface, text-primary, text-secondary, border, action, danger, and focus.
4. Specify the foreground/background pairs that need contrast checks.
5. Define typography roles with family, fallback, size, line-height, weight, and readable measure.
6. Define a spacing scale, layout rhythm, control sizing, and deliberate density modes where required.
7. Define radius, elevation, icon sizing, and motion only as needed by the actual components.
8. Map light/dark or other modes through semantic roles when the task requires multiple themes.
9. Implement foundations with the existing mechanism, such as CSS variables or established theme objects.
10. Record purpose and usage so components share tokens instead of accumulating one-off values.

Use semantic names such as color-text-primary rather than names tied only to a literal color.
Treat token values as project design choices, not borrowed claims about another company's system.

## Design components as contracts

- Start with components used in the requested flow: buttons, inputs, navigation, feedback, tables, or dialogs.
- Define purpose, hierarchy, anatomy, variants, size, content limits, and interaction contract.
- Cover default, hover, focus-visible, active, disabled, loading, selected, error, and success only where meaningful.
- Specify empty, partial, and failure states for data-dependent components.
- Keep actions distinguishable; use a coherent emphasis hierarchy and destructive-action treatment.
- Preserve semantic elements and existing accessible primitives before creating custom widgets.
- Define validation messages, labels, helper text, and recovery actions as part of the component.
- Make composition rules explicit: when to use a component, how it groups, and what should not be nested.
- Use realistic content, long labels, missing data, and variable counts to expose design limits.

Do not fill layouts with invented business metrics just to make a reference composition appear denser.
Do not implement controls that look interactive but have no meaningful action.

## Implement for the current stack

1. In React, fit existing component APIs, ownership, and styling conventions.
2. In HTML/ERB, use semantic markup, shared styles, and existing partial/component conventions.
3. With Hotwire or similar navigation, preserve focus, state, and lifecycle behavior across updates.
4. Reuse an existing UI library when it satisfies the requirements and its version is compatible.
5. If considering a new library, explain the concrete benefit and integration cost before adding it.
6. Use host-specific component systems only when building for that host.
7. Keep reference-derived aesthetics independent from framework selection.

Do not migrate a server-rendered product to React to reproduce a visual reference.
Do not assume a ChatGPT or Stripe-hosted SDK's styling restrictions apply to ordinary web pages.

## Verify accessibility and responsive behavior

- Target the accessibility level agreed for the product; use relevant WCAG 2.2 criteria by default.
- Verify text contrast, non-text indicators, and focus visibility with appropriate measurements.
- Check labels, headings, landmark semantics, keyboard order, and operation without a pointer.
- Follow the applicable WAI-ARIA pattern for custom widgets; prefer native semantics when sufficient.
- For dialogs, check focus entry, containment, closing, and return to a logical element.
- Check target size/spacing, text resizing, reflow, long content, and content-dependent breakpoints.
- Respect reduced-motion preferences when motion is present.
- Convey state through more than color alone and make errors actionable.
- Recheck relevant pairs and states in every theme being delivered.
- Treat automated accessibility checks as partial evidence, not complete conformance certification.

## Render, inspect, and refine

1. Build a representative component specimen or flow using real or clearly labeled sample content.
2. Inspect the rendered interface at narrow and wide sizes and relevant states.
3. Verify hierarchy, rhythm, density, alignment, clipping, overflow, and visible feedback.
4. Exercise the core interaction with keyboard and pointer.
5. Correct observed inconsistencies and repeat only the checks affected by those changes.
6. Capture visual evidence when available and state exactly what it demonstrates.

If rendering is unavailable, deliver the implementation/specification and explicitly identify unverified visuals.
Do not claim a screenshot, contrast result, responsive check, or interaction test that was not produced.

## Output and completion

Deliver the visual direction with source references, semantic tokens, component/state contracts,
implemented changes or requested specifications, and the verification evidence.
Explain material trade-offs and any remaining visual/accessibility limits.
Finish when the requested flow consistently uses the system and relevant states work,
not when only a palette or a static hero looks polished.
