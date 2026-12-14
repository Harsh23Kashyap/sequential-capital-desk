export const methods=['uniform_peak','fixed_priority','self_financing','retrospective_max'];
export function replay(values){
 if(!Array.isArray(values)||values.length<1||values.length>512)throw Error('Enter between 1 and 512 draws.');
 const counts=[0,0,0,0],sums=[0,0,0,0],capital=[1,1,1,1],prior=[.7,.1,.1,.1],trace=[{t:0,e:[1,1,1,1],counts:[0,0,0,0],arm:null,value:null}],tau=[null,null,null,null];let wealth=1;
 for(const [t,draw] of values.entries()){
  const {arm,value}=draw;if(!Number.isInteger(arm)||arm<0||arm>3||!Number.isFinite(value)||value<0||value>1)throw Error('Each draw needs arm 1–4 and a finite outcome from 0 to 1.');
  const past=sums.map((s,i)=>counts[i]?s/counts[i]:.5),raw=past.map(m=>Math.abs(m-.5)+.02),weight=raw[arm]/raw.reduce((a,b)=>a+b,0),factor=1+(past[arm]-.5)*(value-.5)/.26;
  wealth*=1+weight*(factor-1);capital[arm]*=factor;counts[arm]++;sums[arm]+=value;
  const e=[capital.reduce((a,b)=>a+b,0)/4,capital.reduce((s,k,i)=>s+prior[i]*k,0),wealth,Math.max(...capital)];e.forEach((v,i)=>{if(tau[i]===null&&v>=20)tau[i]=t+1;});trace.push({t:t+1,e,counts:[...counts],arm,value});
 }
 return {trace,tau};
}
export function parseDraws(text){return text.trim().split(/\n+/).map((line,i)=>{const parts=line.trim().split(/[,\s]+/);if(parts.length!==2||!parts[0]||!parts[1])throw Error(`Line ${i+1}: use arm, outcome.`);return {arm:Number(parts[0])-1,value:Number(parts[1])};});}
