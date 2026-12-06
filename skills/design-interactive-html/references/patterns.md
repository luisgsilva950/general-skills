# Interaction patterns and review cases

These examples support storyboards and implemented artifacts. They do not grant execution authority; create, render and verify the requested work within the user's scope and actual permissions, preserving existing work and inspecting effects before execution.

## Choose the scene shell

| Content structure | Layout decision | Stress case to review |
| --- | --- | --- |
| A few short, ordered scenes | Use a viewport-height shell with separate header, content, and navigation grid rows. Make the middle row shrink and allow only that region to scroll when required. | Short mobile browser, long translated label, keyboard focus at both ends of the pane. |
| One dense visual investigation | Keep the plot and its direct controls together; on narrow screens, move the reading panel below or disclose secondary detail. If the content is freely read, do not turn scrolling into artificial pagination. | A plot that must still be readable at 320 CSS px; its decision must also be possible in the HTML control and text view. |
| Many items with nonlinear exploration | Offer a real index and explicit selected item, rather than a long string of Next buttons. Preserve position or show the destination when users return. | Returning from a deep detail, resetting filters, and a filter that produces no results. |

For a paginated document, a grid with `auto minmax(0, 1fr) auto` rows can reserve space for navigation instead of floating it over content. Size against the available viewport with a compatibility fallback; account for mobile browser chrome and safe-area insets when applicable. The scrollable region must remain reachable by keyboard and have an identifiable purpose. On extreme zoom or short screens, reflow controls and allow natural document scrolling if a fixed shell would leave too little room to read. That fallback is better than an always-visible bar over unreadable or unreachable content.

Define transitions, not just screenshots: Next and Back put focus on the destination heading, Back restores the answer and relevant selection (not a stale highlight from another scene), and Reset explicitly clears session state. Hide inactive scenes with `hidden` and ensure styling does not override it. Disabled or hidden controls must not strand keyboard focus. Keep optional global shortcuts behind standard navigation, not in place of it.

## Choose how the diagram will render

| Deliverable | Diagram form | What must survive |
| --- | --- | --- |
| One HTML file, fixed topology | Inline SVG or semantic HTML with connections; a static Mermaid drawing can be pre-rendered as inline SVG by its author. | Real nodes and arrows when opened from disk, without a library or network. |
| One HTML file, reader changes the route | Inline nodes and labeled edges driven by the same finite state as the surrounding controls and text. | The chosen route changes without flashing a stale result, moving keyboard focus, or losing context on Back. |
| Hosted page that already renders Mermaid | Mermaid source evaluated by the supported renderer, with a supplied text equivalent. | Output in the actual host, not merely valid source in another tool. Confirm the host's supported version and diagram types. |

**Example: explain a simulated thermostat.** Draw the decision `Temperature below 20 °C?` with explicit `Yes → Heat` and `No → Wait` branches. At `19 °C` emphasize Heat; at exactly `20 °C` emphasize Wait and explain that the condition is strictly “below.” The full decision remains visible when the selection changes. A temperature plot answers a different question, such as how quickly the room warmed; it would not show the decision rule. At narrow widths, stack the branches or shorten the labels without losing the operator or the endpoint.

## Design a linked chart and annotation

**Example: a synthetic tank that starts empty.** Four liters enter per minute. A valve releases one or three liters per minute for the first three minutes; assume both rates are constant and the tank does not overflow. A three-scene explainer can use a line chart to compare net accumulation without pretending to have measured water flow.

| Scene | Reader action | Visible consequence and focus |
| --- | --- | --- |
| Predict | Predict which valve setting ends with more water. | Show the starting state and the rates, not the predicted result. Keep the next action in the navigation row, independent of chart height. |
| Compare | Select `1 L/min` or `3 L/min`, then inspect minute `0`, `1`, `2`, or `3` with a labeled native control. | Use axes of `0–3 min` and `0–9 L` in both scenarios. The series are `0, 3, 6, 9` and `0, 1, 2, 3`. At minute 2 with the larger setting, label the selected point `2 L` and highlight the exact term `4 − 3 = 1 L/min` in the explanation. Changing the selection clears the previous highlight, not the axis. Give the chart a text description and expose exact values in HTML. |
| Apply | Given a second tank that already holds 5 L, predict what equal inflow and outflow do. | Check whether the reader separates a zero rate of change from zero volume: the tank remains at 5 L. Do not mark a revealed result as an independent prediction. |

The core state is the scene, valve setting, inspected minute, and prediction outcome. Derive the annotation, chart point, values, and explanation from those selections. If a quiz reveals the answer later, accessible text and chart descriptions must not leak it into an earlier scene. A dependency graph for an evidence chain can use the same structure but must label unknown or unvisited links instead of inventing numeric scores.

## Separate observed evidence from planned checks

- **Static trace:** name concrete inputs, expected diagram branches, points, or evidence tokens, the update when a selection changes, and the resulting next action. Include alternate paths, an endpoint, and reset or return as applicable. Verify arithmetic and identify what the source cannot establish.
- **Browser checks for an implementation:** open at the requested URL or directly from disk with the network disabled; confirm that the diagram renders as labeled nodes and edges, not source text or an empty box. Exercise an alternate path and the keyboard equivalent. Inspect the densest and longest-copy scene on wide and narrow/short viewports, with zoom or large text; confirm that Next remains locatable before and after feedback and that its chrome never covers a focused control. Compare at least one selected branch or plotted value with its text at a boundary; verify that selecting another value removes the old annotation. With reduced motion, the same information and controls must remain. Run these checks when available within the authorized scope, capture relevant evidence and report actual results. Identify any missing browser access or checks; do not claim a preview based on a source review.
