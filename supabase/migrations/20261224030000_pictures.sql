-- Public storage for the game's own copies of pictures. Only the owner can add files:
-- there are no policies, so players can download by address and nothing else.
insert into storage.buckets (id, name, public) values ('pictures', 'pictures', true);
