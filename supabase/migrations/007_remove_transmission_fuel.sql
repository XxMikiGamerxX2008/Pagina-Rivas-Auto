-- ============================================================================
-- 007_remove_transmission_fuel.sql — Campos que el negocio ya no usa
--
-- La transmisión y el combustible no son datos necesarios para el stock: se
-- eliminan de la tabla y sus enums. Es destructivo a propósito (demo).
-- ============================================================================

alter table public.vehicles drop column if exists transmission;
alter table public.vehicles drop column if exists fuel_type;

drop type if exists vehicle_transmission;
drop type if exists vehicle_fuel_type;
