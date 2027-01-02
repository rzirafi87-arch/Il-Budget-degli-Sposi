import {celebrationCopy,getCelebrationCopy,celebrationTaskCopy} from './copy';
it('provides complete nonempty copy in five locales with no crossed event wording',()=>{
 const keys=Object.keys(celebrationCopy.it).sort();
 expect(Object.keys(celebrationCopy).sort()).toEqual(['de','en','es','fr','it']);
 for(const copy of Object.values(celebrationCopy)){
  expect(Object.keys(copy).sort()).toEqual(keys);
  for(const value of Object.values(copy))expect(typeof value==='string'&&value.trim().length>0).toBe(true);
  // The wedding anniversary, engagement party and proposal titles name the marriage on purpose; the baptism names itself.
  const others=Object.entries(copy).filter(([key])=>!['anniversary','engagement-party','proposal','baptism'].includes(key));
  expect(JSON.stringify(others)).not.toMatch(/18 anni|wedding|matrimonio|battesimo/i);
 }
 expect(getCelebrationCopy('unknown')).toBe(celebrationCopy.it);
});

it('adapts venue preparation and confirmation to each scenario in all languages',()=>{
 for(const locale of Object.keys(celebrationCopy)){
  for(const id of ['prepare','final'] as const){
   const labels=['home','restaurant','hall'].map(scenario=>celebrationTaskCopy(locale,id,scenario));
   expect(new Set(labels).size).toBe(3);
   expect(labels.every(label=>label.trim().length>0)).toBe(true);
  }
 }
});
