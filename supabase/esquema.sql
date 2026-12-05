create table if not exists atenciones (
  id uuid primary key default gen_random_uuid(),
  paciente_id text not null,
  ficha jsonb not null,
  creada_en timestamptz default now()
);

create table if not exists derivaciones (
  id text primary key,
  atencion_id uuid references atenciones on delete cascade,
  paciente_id text not null,
  prioridad text not null,
  derivacion jsonb not null,
  creada_en timestamptz default now()
);

create index if not exists atenciones_paciente_idx on atenciones (paciente_id);
create index if not exists derivaciones_paciente_idx on derivaciones (paciente_id);
create index if not exists derivaciones_prioridad_idx on derivaciones (prioridad, creada_en desc);

-- Sin políticas: solo la service role (api/) accede; la anon key queda sin permisos.
alter table atenciones enable row level security;
alter table derivaciones enable row level security;
