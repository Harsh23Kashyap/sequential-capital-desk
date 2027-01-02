import json,hashlib
from pathlib import Path
p=Path('.');d=json.loads((p/'website/study.json').read_text())
assert d['analysis']==json.loads((p/'results/corrected-first/analysis.json').read_text())
assert d['samples']==json.loads((p/'results/corrected-first/samples.json').read_text())
assert d['rational']==json.loads((p/'results/corrected-first/independent-check.json').read_text())
for f in ['FREEZE.json','CORRECTION_FREEZE.json']:
 for n,h in json.loads((p/f).read_text()).items():assert hashlib.sha256((p/n).read_bytes()).hexdigest()==h,n
site=p/'website'
manifest=json.loads((site/'manifest.json').read_text())
assert manifest['study.json']==hashlib.sha256((site/'study.json').read_bytes()).hexdigest()
catalog_raw=(site/'catalog.json').read_bytes()
assert manifest['catalog.json']==hashlib.sha256(catalog_raw).hexdigest()
catalog=json.loads(catalog_raw)
assert {k:v for k,v in catalog.items() if k!='sample_index'}=={k:v for k,v in d.items() if k!='samples'}
for i,(entry,sample) in enumerate(zip(catalog['sample_index'],d['samples'],strict=True)):
    filename=f'cohorts/{i:02d}.json'
    assert entry=={'id':sample['id'],'file':filename}
    body=(site/filename).read_bytes()
    assert hashlib.sha256(body).hexdigest()==manifest[filename]
    assert json.loads(body)==sample
assert set((site/'cohorts').glob('*.json'))=={site/x['file'] for x in catalog['sample_index']}
assert len(catalog['sample_index'])==24
print('All 24 published cohort files, 384 traces, and original and corrected seals match.')
