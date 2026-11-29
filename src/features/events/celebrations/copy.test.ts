import {celebrationCopy,getCelebrationCopy,celebrationTaskCopy,celebrationModules} from './copy';
it('keeps all five module links in the isolated preview and retains identity',()=>{
 for(const locale of ['it','en','fr','es','de']){
  const links=celebrationModules(locale,'event-a','fifty');expect(links).toHaveLength(5);
  for(const link of links){expect(link.href).toMatch(new RegExp(`^/${locale}/anteprima/feste/moduli/`));expect(link.href).toContain('eventId=event-a&type=fifty');expect(link.label.trim()).not.toBe('');}
 }
});
it('provides complete nonempty copy in five locales with no crossed event wording',()=>{
 const keys=Object.keys(celebrationCopy.it).sort();
 expect(Object.keys(celebrationCopy).sort()).toEqual(['de','en','es','fr','it']);
 for(const copy of Object.values(celebrationCopy)){
  expect(Object.keys(copy).sort()).toEqual(keys);
  for(const value of Object.values(copy))expect(typeof value==='string'&&value.trim().length>0).toBe(true);
  expect(JSON.stringify(copy)).not.toMatch(/18 anni|wedding|matrimonio|battesimo/i);
 }
 expect(getCelebrationCopy('unknown')).toEqual(getCelebrationCopy('it'));
 for(const locale of Object.keys(celebrationCopy)){
  const copy=getCelebrationCopy(locale);
  for(const key of ['celebrationType','eventName','create','retryCreate','createError'] as const)expect(copy[key].trim()).not.toBe('');
 }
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
