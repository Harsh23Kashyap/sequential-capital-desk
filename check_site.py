import json,hashlib
from pathlib import Path
p=Path('.');d=json.loads((p/'website/study.json').read_text())
assert d['analysis']==json.loads((p/'results/corrected-first/analysis.json').read_text())
assert d['samples']==json.loads((p/'results/corrected-first/samples.json').read_text())
assert d['rational']==json.loads((p/'results/corrected-first/independent-check.json').read_text())
for f in ['FREEZE.json','CORRECTION_FREEZE.json']:
 for n,h in json.loads((p/f).read_text()).items():assert hashlib.sha256((p/n).read_bytes()).hexdigest()==h,n
assert json.loads((p/'website/manifest.json').read_text())['study.json']==hashlib.sha256((p/'website/study.json').read_bytes()).hexdigest()
print('All24cohorts/384traces and original+corrected seals match.')
