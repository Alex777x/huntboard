# Third-Party Notices

HuntBoard includes independently implemented TypeScript utilities and curated public data informed by the following open-source project. No trademarked project name is used inside HuntBoard's interface.

## career-ops-hq/career-ops

- **Repository:** https://github.com/career-ops-hq/career-ops
- **Author:** Santiago Fernández de Valderrama and contributors
- **Code / Heuristics License:** MIT License (Copyright (c) 2026 Santiago Fernández de Valderrama)
- **Public Employer Board Directory (`employers/`):** Creative Commons Attribution 4.0 International (CC BY 4.0)

### Scope of Adaptation

- `src/lib/career-intel/ats-audit.ts`: Deterministic CV structure and ATS parseability audit inspired by `verify-ats.mjs`.
- `src/lib/career-intel/skill-gap.ts`: Zero-LLM three-bucket skill-gap classifier (`existing`, `supportedByResume`, `gap`) inspired by `jd-skill-gap.mjs`.
- `src/lib/career-intel/cv-fact-check.ts`: Baseline CV consistency and metric/company/date verification gate inspired by `verify-cv-facts.mjs`.
- `src/lib/career-intel/repost-detector.ts`: Repost and duplicate listing detector using title word-set identity, source host grouping, and minimum/maximum span guards inspired by `detect-reposts.mjs`.
- `src/lib/career-intel/pipeline-analytics.ts`: Follow-up cadence tracking, right-censored pipeline velocity reporting, and all-in annual compensation calculator inspired by `followup-cadence.mjs`, `funnel-velocity.mjs`, and `all-in-comp.mjs`.
- `src/lib/career-intel/ats-boards.ts` & `src/data/ats-employers.json`: Public Greenhouse, Lever, and Ashby JSON board connectors and 13,254 curated/filtered public employer board entries (6,952 Greenhouse, 4,104 Ashby, 2,198 Lever; 551 EU-tagged) adapted under MIT / CC BY 4.0.
- `src/lib/career-intel/link-liveness.ts`: Conservative zero-LLM job link liveness checker inspired by `check-liveness.mjs` and `liveness-api.mjs` / `liveness-core.mjs`.

### MIT License

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
