-- Several ways of celebrating (20261230190000): synthetic checks on the plan validator only.
do $$
declare base jsonb := '{"version":1,"eventType":"graduation","role":"organizer","scenario":"toast","celebrantName":"Synthetic","age":null,"eventDate":null,"startTime":"","venue":"","address":"","replyBy":null,"replyContact":"","theme":"","privateNotes":"","programme":[],"completed":{}}';
begin
  if not private.valid_celebration_party_plan(base) then raise exception 'plain plan rejected'; end if;
  if not private.valid_celebration_party_plan(base || '{"moreScenarios":["dinner","hall"]}') then raise exception 'several ways rejected'; end if;
  if private.valid_celebration_party_plan(base || '{"moreScenarios":["toast"]}') then raise exception 'main way repeated accepted'; end if;
  if private.valid_celebration_party_plan(base || '{"moreScenarios":["dinner","dinner"]}') then raise exception 'duplicate accepted'; end if;
  if private.valid_celebration_party_plan(base || '{"moreScenarios":["weekend"]}') then raise exception 'other event way accepted'; end if;
  if private.valid_celebration_party_plan(base || '{"moreScenarios":[]}') then raise exception 'empty list accepted'; end if;
  if private.valid_celebration_party_plan(base || '{"scenario":"undecided","moreScenarios":["dinner"]}') then raise exception 'extra ways without main accepted'; end if;
  raise notice 'celebration more scenarios: all checks passed';
end $$;
