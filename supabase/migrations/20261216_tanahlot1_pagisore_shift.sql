-- Migrasi: Tambah opsi shift Pagi dan Sore (08.00–19.00) pada kantor Tanah Lot 1
insert into public.office_shifts (office_id, shift_code, label, start_time, end_time, sort_order) values
  ('tanah-lot-1', 'pagi-sore', 'Pagi dan Sore (08.00–19.00)', '08:00', '19:00', 4)
on conflict (office_id, shift_code) do update
set
  label = excluded.label,
  start_time = excluded.start_time,
  end_time = excluded.end_time,
  sort_order = excluded.sort_order;
