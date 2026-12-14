# Capital Desk — checked findings

A bounded, independent point-null extension of Cho,Gan&Kallus's PEAK. We compare uniform averaging, fixed prior(.7,.1,.1,.1), a past-dependent self-financing allocation, and the unsafe uncorrected maximum. Three outcome families, two sampling policies, four mean configurations,4,096 trajectories per cohort:98,304 trajectories total,512 draws each. No HeartSteps data or full paper replication.

The corrected primary estimate is **+0.7121 percentage points** self-financing minus uniform detection by 512 draws, across the 6 sparse-signal cohorts. Paired approximate 95%Monte Carlo interval **[+0.4685,+0.9557]pp**. This modest average conceals losses: contaminated-beta round-robin detection falls from 98.120% to 93.628%, while Bernoulli round-robin rises 31.665% to 40.723%. There is no universal power improvement. The fixed prior explicitly favors the known sparse-signal arm; its comparison is not an information-neutral baseline.

Under the Bernoulli null, the uncorrected maximum crosses the nominal 5%threshold on 14.014% of round-robin and 13.403% of adaptive-sampling trajectories. Uniform PEAK crosses on 3.760% and 3.394%; self-financing on 2.686% and 2.954%. These finite-grid estimates do not establish a universal error rate. The valid methods' guarantee instead follows from conditional mean-zero increments and nonnegative capital under the stated assumptions.

Independent rational enumeration covers all 4,096 binary null paths per policy at horizon 12. The 3 valid terminal expectations are exactly 1. The maximum's expectations are 229453/86528 and 70011075239/19770609664. Terminal means are distinct from boundary-crossing probabilities. Numeric capital/first crossings match the rational tree; all 384 preindexed full-length web traces match saved first crossings. Corrected first/fresh artifacts are byte-identical.

## Retained implementation failures

The initial runner overestimated the pooled standard error bysqrt(6) and broke exact Bernoulli tie ordering through floating subtraction. Independent checks caught both. Original outputs and failure logs remain under results/first. INTERVAL_CORRECTION.md and TIE_POLICY_CORRECTION.md precede the corrected runs; original FREEZE.json and CORRECTION_FREEZE.json remain unchanged. The repaired implementation was frozen after first outcomes were seen; do not call this a pristine first-pass study. No method, coefficient, generator, sample count, horizon, seed or success criterion changed.

## Limits

Independent authored extension, not a new general theorem. Point-null monitoring is not composite-region inference or best-arm selection. Conditional stationarity, boundedness and predictable sampling/allocation matter; none are verified for user-supplied examples. No clinical, production, causal or human-benefit validation. Restricted stopping means include censored paths at 513; reported detections are horizon-limited. No generalization beyond the tested generators is established.
