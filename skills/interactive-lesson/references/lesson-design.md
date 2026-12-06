# Lesson design and review

Use this reference for storyboards, interactive simulations and standalone HTML. Examples explain design choices without granting execution authority. Deliver the requested storyboard or create and verify the requested artifact within the current authorization and actual permissions.

## Design from the exercise backward

Write the final task first. List the causal steps or evidence the learner must use to solve it. Then design a worked case that shows those steps and a guided variation that removes one piece of support. When a learner could get the right answer for the wrong reason, ask for the intermediate state or justification that distinguishes those paths.

Give each scene a title that states the current question or finding. Keep labels near what they describe. Draw the stable entities once; use position, labels, or line styles to show what changed. A step that changes several independent variables does not isolate the cause. Use motion only to show direction, ordering, or change, and provide the same settled states in static steps. For a software walkthrough, identify the product and version so the learner knows which details are portable; label a reconstruction and cite the evidence it is based on.

## Specify the interaction before proposing code

| Learner action | Proposed behavior |
| --- | --- |
| Continue or Back | Move one step. Show progress and identify the current step in text; do not auto-advance or wrap past the ends. On navigation, put focus somewhere meaningful such as the destination heading. |
| Check an answer | Reveal only the selected answer's feedback, explain why, and leave room to retry. Keep the control reachable and announce the result to assistive technology without moving focus unexpectedly. |
| Ask for a hint, reveal, or skip | Give a targeted cue, reveal the rationale, or advance, respectively. Do not represent any of these as independent success. |
| Return to a practice screen or start over | Decide what Back restores and what Reset clears; keep these distinct. Returning must not count a new attempt or expose an answer that was not revealed. |

For HTML, prefer landmarks, a descriptive document title and language, native buttons and labeled form controls, visible focus, and a logical keyboard order. Support narrow screens without hiding content. Never make drag, hover, audio, color, or animation the only way to complete an exercise or interpret its state. Prefer discrete states over a continuous animation timeline unless timing itself is being taught. For motion, respect reduced-motion preferences and keep the information in the static result.

Derive the explanatory text, picture, and feedback from the same lesson state. The same step and inputs should give the same result regardless of navigation history; model any intentionally retained answers or reveals explicitly as inputs to that state. Do not rely on timers for progression or the network for core assets or grading. Use persistent progress storage only when requested, with an explicit scope and a usable lesson when storage is unavailable. For subjective responses, show a rubric or comparison example after the learner chooses to reveal it; do not grade free text with brittle keyword matching.

## Worked storyboard: average speed and idle time

**Target:** compute total distance divided by total elapsed time, including stops. **Scope:** synthetic values in minutes and meters; no unit conversions. Two equal-time moving segments give one believable wrong calculation, and the transfer changes which durations are equal.

**Opening copy for a first encounter:** “A shop is waiting for a delivery cart. It rolls for a minute, stops for two minutes at a closed gate, then rolls for one more minute to the shop. The driver says, ‘I drove for two minutes.’ The shopkeeper says, ‘I waited four.’ Neither clock is broken: the driver counted only the minutes the wheels turned. The shopkeeper’s clock kept running at the gate. To tell the next shop how long a delivery takes, we need the shopkeeper’s clock.”

Now put the distances beside those same three moments. The cart covered 180 meters in the four minutes the shop waited: 45 meters per minute over the whole trip. **Average speed** gives that single rate for the trip; it does not mean the wheels turned at that speed while the gate was closed. The shorter-stop prediction below now has a reason: the next shop wants to know what an earlier opening would change.

| Screen | What the learner sees or does | Result and feedback |
| --- | --- | --- |
| 1. Which clock counts? | Delivery cart: 60 m in 1 min, stopped for 2 min, then 120 m in 1 min. Follow the clock through all three segments. | Show totals of 180 m and 4 min; the distance stays fixed during the stop but the clock advances. |
| 2. Calculate the worked case | Continue from totals to the quotient. | 180 ÷ 4 = 45 m/min. The moving-only rate is 90 m/min; it answers a different question because it drops the stop. |
| 3. Predict the effect of a shorter stop | Change the stop from 2 min to 1 min. Choose 45, 60, or 90 m/min before checking. | 45 keeps the old denominator; 60 uses the same 180 m over 3 min; 90 omits the stop. A hint asks which total changed. Retry and reveal are separate actions. |
| 4. Apply the rule to different durations | Shuttle: 100 m in 1 min, then 100 m in 3 min with no stop. Ask for the rate and denominator before revealing. | 200 ÷ 4 = 50 m/min. The segments have equal distances but unequal durations, so averaging their individual speeds gives the wrong rate. |
| 5. Return to the cart | Compare the two rates in the opening example and select which answers an arrival-time question. | The elapsed-time rate includes the stop. A reveal is useful for review, not evidence of an unaided answer. |

If the five-screen count is not fixed, screens 1 and 2 can become one worked example: keep the three segments and their totals together, then show the quotient beside them. The learner can see why the stopped minute belongs in the denominator without turning back. Keep screen 3's prediction distinct: displaying the shorter-stop quotient beside the prompt would let the learner copy it rather than reason about the changed denominator.

## Review in two passes

- **By inspection:** check the goal against the transfer task, recompute every result and distractor, trace hint/reveal/retry/Back/finish, and inspect the proposal for dependencies, side effects, and unsupported claims. Verify that one can interpret the states from their labels alone.
- **Browser checks for an implementation:** navigate using only the keyboard, enter and correct a wrong answer, reveal and skip, revisit a prior screen, and go from the last screen back or to Reset. Check focus, feedback announcements, text reflow on a narrow screen, reduced motion, and loading with network access disabled. Run these checks when browser access is available within the authorized scope and report their actual results. A storyboard or source review does not establish that they pass; identify any unexecuted checks explicitly.
