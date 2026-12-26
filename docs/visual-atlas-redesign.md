# Inference Atlas visual redesign

## Public reference research
- [Stripe: how the interactive globe is made](https://stripe.com/blog/globe): one memorable interactive artifact, purpose-built rendering, and progressive fallback. The engineering article's white grid and visual hierarchy were directly reviewed. No globe asset is reused.
- [Bartosz Ciechanowski: Mechanical Watch](https://ciechanow.ski/mechanical-watch/): diagrams are teaching objects with motion, camera manipulation, parameter controls and pause. The public page structure and controls were directly reviewed; the external model was still loading in the initial capture. No model is reused.
- [Linear](https://linear.app/), [UI refresh](https://linear.app/changelog/2026-03-12-ui-refresh): a short primary headline and dominant product visual, deliberate hierarchy, quiet navigation. The first screen was directly reviewed.
- [Lusion](https://lusion.co/): candidate for cinematic 3D narrative; the initial browser capture remained in the preloader, so no specific rendered effect is attributed to it.

## Application
An original procedural Three.js homepage exhibit contains three separate teaching scenes: a conceptual accelerator package, conceptual Prefill/Decode serving topology, and logical token/KV state. These are illustrations, not real chip or physical network layouts, measurements, or claims about production. Play/pause, orbit mode, scene-specific links and a rendered static poster keep the exhibit usable without WebGL, without JavaScript, or with reduced motion. The surrounding site remains a light technical reading surface; dark stages concentrate attention on mechanism diagrams instead of darkening the entire library. News, search, catalog and existing experiments remain linked.

## Regression verification
- 137 repository unit tests passed; 691 built pages; 2,341 text files checked for encoding defects, zero defects.
- Real Chromium browser verification covered 18 journeys (three WebGL scenes, keyboard and pause/orbit, three fallback paths, original labs, search, filters, dark preference and three viewport sizes). 674/674 article and report routes passed; 1,613/1,613 original inline images decoded.
- The final refinement restores default poster/caption on a runtime reduced-motion or WebGL fallback transition and preserves readable spacing in the mobile wordmark.
