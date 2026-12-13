-- Migrasi: Kolom koordinat & radius GPS per kantor pada tabel public.offices
alter table public.offices add column if not exists latitude double precision;
alter table public.offices add column if not exists longitude double precision;
alter table public.offices add column if not exists radius_meters integer;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'offices_radius_meters_check'
      and conrelid = 'public.offices'::regclass
  ) then
    alter table public.offices
      add constraint offices_radius_meters_check
      check (radius_meters is null or (radius_meters >= 10 and radius_meters <= 5000));
  end if;
end $$;
