import {currentPrize,regionMap,money,round2} from './data.js';

// A cleared node keeps its award until the player claims it at the alarm.
// Evaluate the bounty bonus at collection, independently of the repeat-wave payout.
export function pendingValue(s,r){
  return currentPrize({...s,cleared:[]},r);
}
export function claimPrize(g,id){
  const s=g.s,r=regionMap[id],index=s.pendingPrizes.indexOf(id);
  if(g.active||!r||index<0||!s.cleared.includes(id))return false;
  const cash=pendingValue(s,r);
  s.pendingPrizes.splice(index,1);
  s.cash=round2(s.cash+cash);
  s.cores+=r.core;s.oil+=r.oilPrize||0;
  g.changed();g.send('coin');g.send('claim',{id,cash,cores:r.core});
  const amounts=[cash?'+'+money(cash):'',r.core?'核心 +'+r.core:'',r.oilPrize?'原油 +'+r.oilPrize:''].filter(Boolean);
  return g.toast('已领取　'+amounts.join('　'));
}

