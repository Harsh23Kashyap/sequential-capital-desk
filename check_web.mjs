import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {replay,parseDraws} from './website/engine.mjs';
const data=JSON.parse(readFileSync('website/study.json','utf8'));
let checked=0;
for(const s of data.samples)for(let n=0;n<16;n++){
 const draws=s.outcomes[n].map((value,t)=>({arm:s.arms[n][t],value}));
 const result=replay(draws);assert.deepEqual(result.tau.map(v=>v??513),s.tau[n]);
 for(const point of result.trace){assert.equal(point.counts.reduce((a,b)=>a+b,0),point.t);assert.ok(point.e.every(v=>Number.isFinite(v)&&v>=0));}
 checked++;
}
for(const bad of [[],[{arm:4,value:.5}],[{arm:0,value:NaN}],[{arm:0,value:1.1}],Array(513).fill({arm:0,value:.5})])assert.throws(()=>replay(bad));
assert.throws(()=>replay(parseDraws('1, 1\nwrong')));
assert.deepEqual(replay(parseDraws('1, 1\n2, 0')).trace.at(-1).counts,[1,1,0,0]);
console.log(`${checked} full saved traces: first crossings match, all prefix counts/capitals checked; invalid fixtures rejected.`);
