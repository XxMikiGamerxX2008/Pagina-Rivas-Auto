-- ============================================================================
-- 001_seed.sql — Datos de demostración (supuesto S12)
--   5 ubicaciones físicas + 30 vehículos variados para probar filtros y el
--   semáforo de "Fecha ingreso" de inmediato.
--
-- Espeja la migración 010_stock_business_rules.sql:
--   - domain / vin: nunca faltan los dos a la vez (0km puede quedar sin
--     dominio, pero con VIN).
--   - notes: obligatorias para todo estado.
--   - listed_at: fecha ingreso (fechas relativas a current_date para que el
--     semáforo de colores siempre se vea).
--   - published / published_at: la web solo lee published = true.
--   - owner_name: titular del vehículo.
--
-- Idempotente: los UUID son fijos y todo entra con ON CONFLICT DO NOTHING,
-- así que se puede re-ejecutar sin duplicar ni pisar cambios hechos en la UI.
-- Para volver al estado inicial: ver el bloque RESET al final del archivo.
--
-- Precios en ARS (valores de mercado aproximados a 2026, solo para demo).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Ubicaciones físicas (5 valores fijos, migración 010)
-- ----------------------------------------------------------------------------
insert into public.branches (id, code, name, city, is_active) values
  ('00000000-0000-4000-8000-00000000b101', 'agencia',              'Agencia',              'Gualeguaychú', true),
  ('00000000-0000-4000-8000-00000000b102', 'local-lavalle',        'Local Lavalle',        'Gualeguaychú', true),
  ('00000000-0000-4000-8000-00000000b103', 'galpon',               'Galpón',               'Gualeguaychú', true),
  ('00000000-0000-4000-8000-00000000b104', 'agencia-litoral',      'Agencia Litoral',      'Gualeguaychú', true),
  ('00000000-0000-4000-8000-00000000b105', 'agencia-buenos-aires', 'Agencia Buenos Aires', 'Buenos Aires', true)
on conflict (id) do nothing;

-- ----------------------------------------------------------------------------
-- Vehículos
--
-- branch_id: b101 Agencia · b102 Local Lavalle · b103 Galpón ·
--            b104 Agencia Litoral · b105 Agencia Buenos Aires
-- listed_at: relativo a hoy (se ve todo el semáforo: blanco/naranja/rojo).
-- ----------------------------------------------------------------------------
insert into public.vehicles
  (id, branch_id, vin, domain, brand, model, year, mileage, price, color, status, notes, slug, category, version, owner_name, listed_at, published, published_at)
values
  -- Agencia (b101) ---------------------------------------------------------------
  ('00000000-0000-4000-8000-00000000a001', '00000000-0000-4000-8000-00000000b101', '8AJBA3CD5JR012847', 'AB123CD', 'Toyota',      'Hilux CD 4x4 SRV',              2023,  45000, 42900000.00, 'Blanco',   'available',  'Único dueño. Service oficial Toyota al día.', 'toyota-hilux', 'Pickup', 'CD 4x4 SRV', 'PEREZ JUAN',            current_date - 10,  true, current_date - 10),
  ('00000000-0000-4000-8000-00000000a002', '00000000-0000-4000-8000-00000000b101', '9BWZZZ2HZNA110452', 'AC456EF', 'Volkswagen',  'Amarok Comfort 3.0 V6 AT',      2024,  27500, 51400000.00, 'Gris Grafito',   'available',  '180 HP. Garantía de fábrica vigente hasta 2027.', 'volkswagen-amarok', 'Pickup', 'Comfort 3.0 V6 AT', 'GOMEZ LUIS',   current_date - 45, true, current_date - 45),
  ('00000000-0000-4000-8000-00000000a003', '00000000-0000-4000-8000-00000000b101', null,                'AD789GH', 'Ford',        'Territory SEL',                 2024,  27700, 39800000.00, 'Negro', 'available',  'Techo panorámico. Financiación hasta 24 cuotas.', 'ford-territory', 'SUV', 'SEL', 'DIAZ MARIA',    current_date - 120, true, current_date - 120),
  ('00000000-0000-4000-8000-00000000a004', '00000000-0000-4000-8000-00000000b101', '93WJS1F34LT900118', 'AE321JK', 'Jeep',        'Renegade Sport 1.8',            2019,  87000, 18400000.00, 'Gris', 'available',  'Cubiertas nuevas. Se toma permuta.', 'jeep-renegade', 'SUV', 'Sport 1.8', 'ROMERO CARLOS', current_date - 20, true, current_date - 20),
  ('00000000-0000-4000-8000-00000000a005', '00000000-0000-4000-8000-00000000b101', '9BD17212GL0245531', 'AF654LM', 'Volkswagen',  'Polo Highline 1.6 MSI',         2022,  41900, 22800000.00, 'Negro', 'reserved',   'Reservado a nombre de M. Ferreyra hasta el viernes.', 'volkswagen-polo', 'Hatchback', 'Highline 1.6 MSI', 'FERREYRA MARTIN', current_date - 60, false, null),
  ('00000000-0000-4000-8000-00000000a006', '00000000-0000-4000-8000-00000000b103', null,                'AG987NP', 'Fiat',        'Toro Freedom 1.8 AT',           2020,  76300, 24300000.00, 'Rojo', 'unavailable', 'En taller: cambio de kit de distribución.', 'fiat-toro', 'Pickup', 'Freedom 1.8 AT', null, current_date - 100, false, null),
  ('00000000-0000-4000-8000-00000000a007', '00000000-0000-4000-8000-00000000b101', '9BRZZZ7C5SR019220', 'AH147QR', 'Renault',     'Duster Intens 1.6',             2022,  44100, 23500000.00, 'Marrón', 'available',  'Recién ingresada. Revisación completa lista.', 'renault-duster', 'SUV', 'Intens 1.6', 'SUAREZ ANA', current_date - 5, true, current_date - 5),
  ('00000000-0000-4000-8000-00000000a008', '00000000-0000-4000-8000-00000000b101', '9BRZZZ4A0SP118804', null,      'Toyota',      'Corolla Cross SEG Hybrid',      2025,   5900, 47500000.00, 'Gris',   'reserved',   'Seña recibida. Pendiente de transferencia.', 'toyota-corolla-cross', 'SUV', 'SEG Hybrid', 'LOPEZ JULIA', current_date - 30, false, null),

  -- Local Lavalle (b102) ----------------------------------------------------------
  ('00000000-0000-4000-8000-00000000a009', '00000000-0000-4000-8000-00000000b102', null,                'AJ258ST', 'Fiat',        'Cronos Drive 1.3',              2022,  38400, 19200000.00, 'Rojo', 'reserved',   'Cliente evalúa plan de ahorro. No publicar.', 'fiat-cronos', 'Sedán', 'Drive 1.3', 'HERNANDEZ PEDRO', current_date - 75, false, null),
  ('00000000-0000-4000-8000-00000000a010', '00000000-0000-4000-8000-00000000b102', '8AGTT5D3XLR204117', 'AK369UV', 'Chevrolet',   'Tracker LT 1.2T',               2023,  31200, 27600000.00, 'Plata', 'available',  'Service de los 30.000 km realizado.', 'chevrolet-tracker', 'SUV', 'LT 1.2T', 'TORRES ELENA', current_date - 15, true, current_date - 15),
  ('00000000-0000-4000-8000-00000000a011', '00000000-0000-4000-8000-00000000b102', '9BRZZZ1B7RP091334', 'AL741WX', 'Toyota',      'Corolla XEI 2.0 CVT',           2024,  12400, 34900000.00, 'Blanco Perlado',   'available',  'Ingreso reciente. Se entrega con service al día.', 'toyota-corolla', 'Sedán', 'XEI 2.0 CVT', 'MOLINA RAUL', current_date - 8, true, current_date - 8),
  ('00000000-0000-4000-8000-00000000a012', '00000000-0000-4000-8000-00000000b102', '9BFZZZ2H2RJ310086', 'AM852YZ', 'Ford',        'Ranger Limited 3.0 V6 AT',      2025,   8500, 68900000.00, 'Azul',   'available',  'Unidad tope de gama. Apta canje cereal.', 'ford-ranger', 'Pickup', 'Limited 3.0 V6 AT', 'ACEVEDO SILVIA', current_date - 50, true, current_date - 50),
  ('00000000-0000-4000-8000-00000000a013', '00000000-0000-4000-8000-00000000b102', null,                'AN963AB', 'Nissan',      'Versa Advance CVT',             2023,  28900, 26700000.00, 'Plata', 'available',  'Importado de México. Garantía hasta 100.000 km.', 'nissan-versa', 'Sedán', 'Advance CVT', 'BENITEZ OLGA', current_date - 95, true, current_date - 95),
  ('00000000-0000-4000-8000-00000000a014', '00000000-0000-4000-8000-00000000b102', '9BHZZZ8C7PJ662001', 'AO174CD', 'Hyundai',     'HB20S Comfort 1.6',             2023,  24600, 21100000.00, 'Gris', 'available',  'Detallado completo hecho. Lista para entregar.', 'hyundai-hb20s', 'Sedán', 'Comfort 1.6', 'CABRAL DIEGO', current_date - 35, true, current_date - 35),

  -- Galpón / resto de ubicaciones (unidades reasignadas por la migración 010) -----
  ('00000000-0000-4000-8000-00000000a015', '00000000-0000-4000-8000-00000000b103', 'VF1RFB00X67120945', 'AP285EF', 'Peugeot',     '208 Feline 1.6 AT',             2021,  62500, 21750000.00, 'Azul', 'sold',       'Vendido el 12/03. Conservar para historial.', 'peugeot-208', 'Hatchback', 'Feline 1.6 AT', null, current_date - 130, false, null),
  ('00000000-0000-4000-8000-00000000a016', '00000000-0000-4000-8000-00000000b103', null,                'AQ396GH', 'Renault',     'Kangoo Express 1.6',            2020,  98300, 14900000.00, 'Blanco', 'unavailable', 'Flota de cliente corporativo. Reparación de caja.', 'renault-kangoo', 'Utilitario', 'Express 1.6', null, current_date - 110, false, null),
  ('00000000-0000-4000-8000-00000000a017', '00000000-0000-4000-8000-00000000b101', '9BRZZZ1N0KP550218', 'AR507JK', 'Toyota',      'Etios XLS 1.5',                 2018, 104700, 13600000.00, 'Gris', 'available',  'Ideal uso intensivo. Cubiertas al 70%.', 'toyota-etios', 'Sedán', 'XLS 1.5', 'DUARTE LUCIA', current_date - 150, true, current_date - 150),
  ('00000000-0000-4000-8000-00000000a018', '00000000-0000-4000-8000-00000000b101', '9BGTT54U0MG305112', 'AS618LM', 'Chevrolet',   'Onix LT 1.2',                   2021,  55800, 16400000.00, 'Blanco', 'available',  'Ingreso de la semana. Sin detalles de mecánica.', 'chevrolet-onix', 'Hatchback', 'LT 1.2', 'IGLESIAS MARCELO', current_date - 3, true, current_date - 3),
  ('00000000-0000-4000-8000-00000000a019', '00000000-0000-4000-8000-00000000b101', '94ZCVAAZ8DC098710', 'AT729NP', 'Toyota',      'Yaris XL 1.5',                  2019,  71200, 15800000.00, 'Blanco', 'sold',       'Entregado con plan de la casa.', 'toyota-yaris', 'Hatchback', 'XL 1.5', null, current_date - 140, false, null),
  ('00000000-0000-4000-8000-00000000a020', '00000000-0000-4000-8000-00000000b104', '8AGCA5AA0JR400923', null,      'Fiat',        'Mobi Like 1.0 (equipo GNC)',    2017, 118400,  9850000.00, 'Blanco',      'available',  'Equipo de GNC de 5ta generación, oblea vigente.', 'fiat-mobi', 'Hatchback', 'Like 1.0', 'QUINTANA SILVINA', current_date - 25, true, current_date - 25),
  ('00000000-0000-4000-8000-00000000a021', '00000000-0000-4000-8000-00000000b104', '9BRZZZ6V5SM000777', null,      'Nissan',      'Leaf e+',                       2022,      0, 32400000.00, 'Blanco', 'available',  '0km de exposición: sin patente asignada, VIN de fábrica.', 'nissan-leaf', 'Hatchback', 'e+', null, current_date - 12, true, current_date - 12),
  ('00000000-0000-4000-8000-00000000a022', '00000000-0000-4000-8000-00000000b104', '9BD37212GL0771204', 'AU832QR', 'Volkswagen',  'Nivus Highline 200 TSI',        2024,  15300, 31200000.00, 'Azul', 'available',  'Demo de la agencia. Se vende con 10% de bonificación.', 'volkswagen-nivus', 'SUV', 'Highline 200 TSI', 'OSSA GABRIEL', current_date - 65, true, current_date - 65),
  ('00000000-0000-4000-8000-00000000a023', '00000000-0000-4000-8000-00000000b104', '9BWAA05U2HT101123', 'AV943ST', 'Volkswagen', 'Gol Trend 1.6', 2019, 92000, 14500000.00, 'Gris', 'available', 'Segundo dueño. Al día.', 'volkswagen-gol-trend', 'Hatchback', 'Trend 1.6', 'GODOY CRISTINA', current_date - 80, true, current_date - 80),
  ('00000000-0000-4000-8000-00000000a024', '00000000-0000-4000-8000-00000000b105', '9BFJK4K53LB102345', 'AW054UV', 'Ford', 'Ka 1.5', 2020, 68000, 15800000.00, 'Rojo', 'available', 'Único dueño. Cubiertas nuevas.', 'ford-ka', 'Hatchback', 'SE 1.5', 'BRITO FERNANDA', current_date - 42, true, current_date - 42),
  ('00000000-0000-4000-8000-00000000a025', '00000000-0000-4000-8000-00000000b105', '93Y5SRF64NJ201789', 'AX165WX', 'Renault', 'Sandero 1.6', 2022, 41000, 19900000.00, 'Blanco', 'available', 'Recién llegada de permuta. Fotografiar.', 'renault-sandero', 'Hatchback', 'Expression 1.6', 'SOTO GUSTAVO', current_date - 18, true, current_date - 18),
  ('00000000-0000-4000-8000-00000000a026', '00000000-0000-4000-8000-00000000b105', '9BWDB45U5MT103456', 'AY276YZ', 'Volkswagen', 'Voyage 1.6', 2021, 55000, 17800000.00, 'Plata', 'available', 'Revisión de 60.000 km realizada.', 'volkswagen-voyage', 'Sedán', 'Comfortline 1.6', 'NUNEZ PAULA', current_date - 55, true, current_date - 55),
  ('00000000-0000-4000-8000-00000000a027', '00000000-0000-4000-8000-00000000b105', '9BFZK55P4MB104567', 'AZ387AB', 'Ford', 'EcoSport 1.5', 2021, 49000, 23500000.00, 'Azul', 'available', 'Service oficial al día.', 'ford-ecosport', 'SUV', 'SE 1.5', 'AGUIRRE HUGO', current_date - 70, true, current_date - 70),
  ('00000000-0000-4000-8000-00000000a028', '00000000-0000-4000-8000-00000000b105', '9BGKS69T0KB105678', 'BA498CD', 'Chevrolet', 'Prisma 1.4', 2019, 78000, 15200000.00, 'Gris', 'available', 'Preparación de pintura terminada.', 'chevrolet-prisma', 'Sedán', 'LT 1.4', 'MARTINEZ ROSA', current_date - 88, true, current_date - 88),
  ('00000000-0000-4000-8000-00000000a029', '00000000-0000-4000-8000-00000000b101', '19XFC2507NE106789', 'BC509EF', 'Honda', 'Civic 2.0', 2022, 33000, 38500000.00, 'Negro', 'available', 'Tope de gama. Único dueño.', 'honda-civic', 'Sedán', 'EX 2.0', 'SOSA VERONICA', current_date - 28, true, current_date - 28),
  ('00000000-0000-4000-8000-00000000a030', '00000000-0000-4000-8000-00000000b102', '93Y4SRH64MJ107890', 'BD610GH', 'Renault', 'Logan 1.6', 2021, 61000, 16900000.00, 'Blanco', 'reserved', 'Reservado con seña. Pendiente de transferencia.', 'renault-logan', 'Sedán', 'Expression 1.6', 'LUGO ADRIAN', current_date - 48, false, null)
on conflict (id) do nothing;

-- ----------------------------------------------------------------------------
-- Comprobación del seed
-- ----------------------------------------------------------------------------
-- select b.name, v.status, v.published, count(*)
-- from public.vehicles v join public.branches b on b.id = v.branch_id
-- group by 1, 2, 3 order by 1, 2;

-- ----------------------------------------------------------------------------
-- RESET (opcional, solo en desarrollo): vuelve la base al estado del seed.
-- Descomentar y ejecutar a mano. NUNCA correr en producción.
-- ----------------------------------------------------------------------------
-- delete from public.vehicles where id::text like '00000000-0000-4000-8000-00000000a%';
-- delete from public.branches where id::text like '00000000-0000-4000-8000-00000000b1%';
