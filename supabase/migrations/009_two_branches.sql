-- ============================================================================
-- 009_two_branches.sql — Solo 2 sucursales: Principal y Chevrolet
--
-- b001 pasa a ser "Eskina Principal" y b002 "Eskina Chevrolet". Las 11 fichas
-- de la sucursal Sur (b003) se reparten para dejar 15 y 15, y b003 se elimina.
-- Idempotente: se puede reejecutar.
-- ============================================================================

update public.branches
set code = 'principal', name = 'Eskina Principal'
where id = '00000000-0000-4000-8000-00000000b001';

update public.branches
set code = 'chevrolet', name = 'Eskina Chevrolet'
where id = '00000000-0000-4000-8000-00000000b002';

update public.vehicles set branch_id = '00000000-0000-4000-8000-00000000b001'
where id in (
  '00000000-0000-4000-8000-00000000a015',
  '00000000-0000-4000-8000-00000000a016',
  '00000000-0000-4000-8000-00000000a017',
  '00000000-0000-4000-8000-00000000a018',
  '00000000-0000-4000-8000-00000000a019'
);

update public.vehicles set branch_id = '00000000-0000-4000-8000-00000000b002'
where id in (
  '00000000-0000-4000-8000-00000000a020',
  '00000000-0000-4000-8000-00000000a021',
  '00000000-0000-4000-8000-00000000a022',
  '00000000-0000-4000-8000-00000000a026',
  '00000000-0000-4000-8000-00000000a027',
  '00000000-0000-4000-8000-00000000a028'
);

delete from public.branches
where id = '00000000-0000-4000-8000-00000000b003';
