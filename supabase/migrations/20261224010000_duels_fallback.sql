-- Duels show Panoramax when Google refuses, so a match never has to stop for that.
drop function public.duel_unavailable(uuid);
update private.duels set ended = 'abandoned' where ended = 'unavailable';
alter table private.duels drop constraint duels_ended_check, add constraint duels_ended_check
  check (ended in ('played', 'forfeit', 'abandoned'));
comment on column private.locations.street_view is 'Google has a picture within 100 m. Duels only use these places.';
