# Practices and sources

Sources reviewed on 2026-12-04.

| Source | What it supports |
| --- | --- |
| [Wattenberg, Viégas, and Johnson — How to Use t-SNE Effectively, Distill](https://distill.pub/2016/misread-tsne/) | Editorial example: a reader learns to distrust an appealing interpretation by comparing changes in inputs across small, explained examples. Study the relationship between a misconception, a controlled comparison, and its annotation; do not reuse the design or code. |
| [UK Government Analysis Function — Data visualisation: charts](https://analysisfunction.civilservice.gov.uk/policy-store/data-visualisation-charts/) | Chart selection by relationship, meaningful labels and scales, and comparable data displays. The guidance is not a specification for interactive charts. |
| [W3C WAI — Complex Images](https://www.w3.org/WAI/tutorials/images/complex/) | Text alternatives that convey the essential values, relationships, and trends, not merely the name of a chart type. |
| [W3C WAI — Understanding Focus Not Obscured](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html) and [Understanding Reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) | Keyboard focus must not disappear under author-provided chrome or panels; reflow must preserve content and functionality. The skill aims to keep the whole focused control visible, not only to meet the minimum criterion. |
| [MDN — CSS length and viewport units](https://developer.mozilla.org/en-US/docs/Web/CSS/length#relative_length_units_based_on_viewport) | How small, large, and dynamic viewport units respond to resizing browser chrome and why a bare `100vh` shell can obscure content on mobile. Check support for the actual target browsers. |
| [MDN — SVG element](https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Element/svg) | Native inline SVG in an HTML document and scaling a drawing through its view box. |
| [Mermaid — Usage](https://mermaid.js.org/config/usage.html) | A Mermaid definition is rendered to SVG by a host or library; Mermaid text alone does not draw a diagram in a standalone HTML document. Check support for the renderer and browser versions in use. |
| [YouTube — Embed videos and playlists](https://support.google.com/youtube/answer/171780?hl=en), [player parameters](https://developers.google.com/youtube/player_parameters), and [minimum functionality](https://developers.google.com/youtube/terms/required-minimum-functionality) | Supported timestamp and caption parameters, privacy-enhanced mode, player size and referrer requirements. The player may refuse playback when the referrer is absent or the video owner disables embedding. |

The scene contract, emphasis strategy, and self-contained delivery default are choices for this collection. A well-chosen example or an inspected HTML proposal does not demonstrate browser behavior, visual quality on an unobserved device, or WCAG conformance.
