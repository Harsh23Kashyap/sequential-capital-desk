# Capital Desk

An interactive desk for sequential evidence allocation, extending the point-null capital process in [Peeking with PEAK](https://proceedings.mlr.press/v235/cho24a.html), Cho, Gan & Kallus, ICML 2024.

[Live application](https://harsh23kashyap.github.io/sequential-capital-desk/)

The study compares fixed averaging, a fixed priority prior, predictable self-financing allocation and an unsafe retrospective maximum across 98,304 simulated trajectories. The repaired primary comparison is a modest +0.71 percentage-point change in sparse-signal detection, with losses in some cohorts. The uncorrected maximum inflates null rejections in the Bernoulli examples. Read FINDINGS.md for exact results and limits.

The application replays 384 preindexed traces, exposes full cohort results and uncertainty, accepts a bounded custom example, and exports a trace with assumptions and personal notes. It does not certify the validity of a monitoring setup.

## Reproduce

Python 3 with NumPy and Node are sufficient:

```sh
python -m pip install -r requirements.txt
OPENBLAS_NUM_THREADS=1 python study_corrected.py results/my-run
python check_corrected.py results/my-run
python check_site.py
node check_web.mjs
python verify_release.py
python -m http.server 4633 --directory website
```

The destination for a new run must not exist. config.json fixes all generators, policies, methods, seeds and the primary estimand. PROTOCOL.md was committed before initial outcomes. Original FREEZE.json seals the initial runner; CORRECTION_FREEZE.json seals later implementation repairs. The independent checker caught a pooled-interval error and a floating-point tie-policy error; original failed outputs are retained. The repaired version was frozen after those first outputs were seen. The corrected first/fresh runs are byte-identical. This distinction is part of the result, not hidden by the clean application.

The paper's 23 pages and appendices were read in full; source reading coverage is in PAPER_READ_LEDGER.md. Upstream code was inspected at `0868a9d875bbb00df078c2cd4c46d3d44e5ba362`, not executed or redistributed because no license was declared. This implementation follows the paper's plain past-mean initialization, rather than claiming parity with smoothed-estimator variants in the released scripts. No paper PDF, source code or HeartSteps participant data are bundled.

No clinical or production safety claim. No new theorem or full paper reproduction claim. QA.md records browser checks and manual gaps.
