from hashlib import sha256
import json
from pathlib import Path


def read(path):
    return json.loads(path.read_text())


def encode(value):
    return json.dumps(value, separators=(',', ':')).encode()


site = Path('website')
results = Path('results/corrected-first')
study = {
    'analysis': read(results / 'analysis.json'),
    'samples': read(results / 'samples.json'),
    'rational': read(results / 'independent-check.json'),
    'protocol_commit': 'd2da656',
    'correction_commit': 'e6876fd',
    'source': 'https://proceedings.mlr.press/v235/cho24a.html',
    'source_pdf_sha256': '06bfeaf7e60be47762a87f7471ef5ed83980bcf92be9b2c5b44bbf3ccb43f9ae',
}
manifest = {}


def save(name, value):
    body = encode(value)
    (site / name).write_bytes(body)
    manifest[name] = sha256(body).hexdigest()


(site / 'cohorts').mkdir(exist_ok=True)
save('study.json', study)
cohorts = []
for index, sample in enumerate(study['samples']):
    filename = f'cohorts/{index:02d}.json'
    save(filename, sample)
    cohorts.append({'id': sample['id'], 'file': filename})
catalog = {key: value for key, value in study.items() if key != 'samples'}
catalog['sample_index'] = cohorts
save('catalog.json', catalog)
(site / 'manifest.json').write_text(json.dumps(manifest) + '\n')
print(f'{len(cohorts)} cohorts; {sum(len(sample["outcomes"]) for sample in study["samples"])} saved traces')
