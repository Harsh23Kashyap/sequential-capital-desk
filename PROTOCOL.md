# Prospective monitoring-allocation study

Frozen before generating any outcomes. Source: Cho,Gan&Kallus PEAK,ICML2024, equations4,8–10. This independently authored extension studies point-null monitoring, not the paper's composite optimization, best-arm identification, HeartSteps results or full empirical replication.

Four bounded streams have null mean.5. c=.26 and first-arm bet is zero; later bets use that arm's plain prior empirical mean. Update sampled-arm K by factor e=1+(past_mean−.5)(X−.5)/c. Unobserved arms stay unchanged.

Methods:
1. uniform_peak: average four original arm capitals.
2. fixed_priority: prior weights(.7,.1,.1,.1), fixed before outcomes.
3. self_financing: start V=1. At each step set prior-history weights w_a proportional to abs(past_mean_a−.5)+.02. Update V by1+w_sampled*(e−1). This reallocates existing capital before observing the next outcome. It does not multiply current arm capitals by retrospectively chosen weights.
4. retrospective_max: maximum original arm capital, compared against20without multiplicity correction. An explicitly unsafe comparator, not a recommended procedure; no type-I guarantee. Finite observed error need not exceedalpha.

For each valid method the conditional expected increment is zero under stationary conditional null means. Nonnegative factors and initial capital1 permit Ville's bound. This elementary closure argument is not claimed novel or a guarantee under drift, delayed selection, unbounded data, observational causal effects or arbitrary fitted residuals.

Fixed grid: config.json.24cohorts:3families×2samplingpolicies×4meanvectors;4096independent trajectories each;512draws/trajectory. Families: Bernoulli(mu),Beta(8mu,8(1−mu)), and.05mass0+.05mass1+.9Beta(8q,8(1−q)),q=(mu−.05)/.9. Sampling roundrobin or largest prior absolute mean deviation (lower-index ties), forcing arm(t//5)%4every fifth global step; initialize every arm once. Same path and sampling for all methods. Sampling is independent of method's rejection state and continues to fixed horizon.

Primary estimand: self_financing minus uniform_peak probability of crossing20by512 in the6sparse-signal cohorts, equal cohort weight. Paired approximate95%MonteCarlo interval from independent-path difference variance, stratified by cohort. No adaptation or one-sided success gate. Negative/zero/uncertain findings retained. Secondary: cohort crossing counts/Wilson intervals, censored stopping-time mean min(tau,513), paired stopping difference, fixed-prior and uncorrected maximum comparisons. Conditional null calibration described with finite-simulation uncertainty, not proved by a MonteCarlo interval. Analytical argument and independent exact finite tree separate.

Independent verification: enumerate all2^12Bernoulli null outcome strings per policy; rational c=13/50 and weights, exact terminal expectations of the3valid methods equal1; verify first crossings and terminal values against float runner. Inspect every recurrence on fixed deterministic path fixtures, invalid data rejection and source/protocol hashes. Results first/fresh must agree byte for byte; preserve failures without rerunning/tuning to improve outcomes. No optional data acquisition or external accounts involved.

Store first16preindexed trajectories/cohort (not chosen for outcomes) for an interactive replay and local custom-sequence diagnostic. All-path aggregate saved separately. Useful application: stream-monitoring desk making sampling, prior allocation and retrospective selection visible, with actual checklist/trace export. It provides statistical-method demonstrations under stated assumptions, not a clinical or production safety certificate.
