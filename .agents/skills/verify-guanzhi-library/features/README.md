# Feature map (user journeys)

Recommended sweep: home/global search → whitepaper catalog → book and chapter → monitoring/radar → job/event/labs → mobile/dark/reduced/no-script. Run scripts/verify-ui.mjs for executable proof; use --all for a wide change.

| Area | User goal | Prove |
|---|---|---|
| Home | Find latest model and report, search a topic, choose shelf | Actual model/report anchors, search submits to results; shortcuts and dialog work |
| Whitepaper catalog | Find one book without scrolling duplicate lists | Unique books, component/group jump, matching query, empty, reset, URL restore; real book link |
| Reading | Find chapter/source, follow mechanism, continue | TOC, next/previous, source link, animation advances/pause stable, zoom/Escape, static fallback |
| Monitoring | Open model-release or report and see evidence | Event anchor and kind, report entry, content and evidence |
| Jobs/events/labs | Find useful filtered entries and links | Empty/reset filters; events preserved; labs routes to existing original interactions |
| Responsive | Navigate mobile and read in light/dark or reduced-motion | No horizontal overflow, menu open/close, dark persistence reload/back, reduced-motion and noscript |

- Lab mission: open /labs/, wait for visible playback, pause and verify clock freeze, choose control-late / simultaneous / KV-late and move the cursor. With KV interval 40 ms and control 120 ms at t=140 ms, expect three received groups, group 4 in flight, 20 ms accumulated wait; full Trace link must carry the same frozen inputs and time. Move to 160 ms, expect 4/4 and 40 ms waiting. Verify input restore and no-script / reduced motion.
- Inference: load custom prompt, click Prefill and RoPE, ensure overview focus and KV positions match actual trace, then finish and verify cache cleared; inspect speculative rejection. Hardware: verify an actual WebGL canvas, 910C HBM exploded state, R-Fork failure and subsequent Ready only after final checks. Headless SwiftShader demonstrates rendering and state, not real GPU fidelity or frame-rate performance.
