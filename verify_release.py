from pathlib import Path
import json,hashlib,subprocess,sys
p=Path(__file__).parent
for f in ['FREEZE.json','CORRECTION_FREEZE.json','WEBSITE_RELEASE.json']:
 for n,h in json.loads((p/f).read_text()).items():assert hashlib.sha256((p/n).read_bytes()).hexdigest()==h,n
for name in ['corrected-first','corrected-fresh']:subprocess.run([sys.executable,'check_corrected.py','results/'+name],check=True,cwd=p)
subprocess.run([sys.executable,'check_site.py'],check=True,cwd=p)
subprocess.run(['node','check_web.mjs'],check=True,cwd=p)
print('Original/correction seals, independent proofs and application checked')
