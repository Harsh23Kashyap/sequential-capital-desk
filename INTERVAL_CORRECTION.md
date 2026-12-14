# Post-run interval implementation correction

The independent checker rejected the first reported primary interval. The runner computed sqrt(sum(var(d_s)/n)/6); equal-weight independent cohort averaging requires sqrt(sum(var(d_s)/n))/6. It divided the variance by6rather than36, overestimating the standard error bysqrt(6). The saved primary estimate, outcome paths, stopping times and methods are unaffected.

Preserve the original sealed runner/checker, first analysis and failure log. Re-run the identical sealed runner once to obtain fresh outputs. Add a separate corrected-analysis projection using only saved stopping arrays, and check it using the independent rational checker with only its input analysis filename redirected. Never replace the first analysis or claim the corrected interval was produced by the original runner. This is an implementation correction to the specified equal-weight estimand, not a new experiment or selected outcome.
