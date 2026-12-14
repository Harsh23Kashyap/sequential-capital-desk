"""Independent rational binary-tree and saved-output arithmetic checker."""
from pathlib import Path
from fractions import Fraction as F
import hashlib,json,sys
import numpy as np

p=Path('.');cfg=json.loads((p/'config.json').read_text());out=Path(sys.argv[1]);summary=json.loads((out/'analysis.json').read_text());tau=np.load(out/'stopping.npz')['tau'];n=cfg['replicates'];h=cfg['horizon']
assert tau.shape==(24,n,4) and ((tau>=1)&(tau<=h+1)).all()
for i,row in enumerate(summary['cohorts']):
 for j,m in enumerate(cfg['methods']):
  saved=row['methods'][m];assert saved['crossings']==int((tau[i,:,j]<=h).sum());assert saved['restricted_stop_mean']==float(tau[i,:,j].mean())
sel=[i for i,r in enumerate(summary['cohorts']) if r['means_label']=='sparse'];d=(tau[sel,:,2]<=h).astype(float)-(tau[sel,:,0]<=h).astype(float);assert summary['primary']['estimate']==float(d.mean())
se=float(np.sqrt(sum(float(row.var(ddof=1))/n for row in d))/6);interval=[float(d.mean())-1.959963984540054*se,float(d.mean())+1.959963984540054*se];assert np.allclose(interval,summary['primary']['paired_monte_carlo95'],rtol=0,atol=1e-15)
proof=[];depth=cfg['exhaustive_depth']
for pi,policy in enumerate(cfg['policies']):
 z=np.load(out/f'exhaustive-{pi}.npz');totals=[F(0)]*4;cross=[0]*4;maxdiff=0.;leaves=0
 def visit(bits,counts,sums,capital,wealth,first):
  global maxdiff,leaves
  t=len(bits)
  if t==depth:
   index=int(''.join(map(str,bits)),2);vals=[sum(capital)/4,sum(w*k for w,k in zip([F(7,10),F(1,10),F(1,10),F(1,10)],capital)),wealth,max(capital)]
   assert np.array_equal(z['tau'][index],first)
   for j,v in enumerate(vals):
    totals[j]+=v;cross[j]+=first[j]<=depth;maxdiff=max(maxdiff,abs(float(v)-z['terminal'][index,j]))
   leaves+=1;return
  means=[s/n if n else F(1,2) for s,n in zip(sums,counts)]
  if policy=='round_robin' or t<4:a=t%4
  elif t%5==0:a=(t//5)%4
  else:a=max(range(4),key=lambda j:abs(means[j]-F(1,2)))
  weights=[abs(m-F(1,2))+F(1,50) for m in means];w=weights[a]/sum(weights)
  for x in [0,1]:
   factor=1+(means[a]-F(1,2))*(x-F(1,2))/F(13,50);ks=capital.copy();ks[a]*=factor;v=wealth*(1+w*(factor-1));ns=counts.copy();ns[a]+=1;ss=sums.copy();ss[a]+=x
   vals=[sum(ks)/4,sum(q*k for q,k in zip([F(7,10),F(1,10),F(1,10),F(1,10)],ks)),v,max(ks)];ts=[t+1 if first[j]==depth+1 and vals[j]>=20 else first[j] for j in range(4)];visit(bits+[x],ns,ss,ks,v,ts)
 visit([], [0]*4,[F(0)]*4,[F(1)]*4,F(1),[depth+1]*4)
 assert totals[:3]==[F(2**depth)]*3 and maxdiff<1e-10
 proof.append({'policy':policy,'leaves':leaves,'valid_terminal_expectations':[str(v/(2**depth)) for v in totals[:3]],'retrospective_max_expectation':str(totals[3]/(2**depth)),'crossing_counts':cross,'max_float_difference':maxdiff})
for name,digest in json.loads((p/'FREEZE.json').read_text()).items():assert hashlib.sha256((p/name).read_bytes()).hexdigest()==digest,name
result={'cohorts':24,'trajectories':24*n,'rational_checks':proof,'sealed_inputs_unchanged':True,'passed':True};(out/'independent-check.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result))
