create table if not exists servers (
    id bigint generated always as identity primary key,
    name text not null unique,
    active boolean not null default true
);

create table if not exists parties (
    id bigint generated always as identity primary key,
    name text not null,
    party_size int not null check (party_size between 1 and 50),
    phone text,
    notes text,
    status text not null default 'waiting'
        check (status in ('waiting', 'called', 'seated', 'done', 'cancelled')),
    server_id bigint references servers(id),
    created_at timestamptz not null default now(),
    called_at timestamptz,
    seated_at timestamptz,
    left_at timestamptz
);

create table if not exists reservations (
    id bigint generated always as identity primary key,
    name text not null,
    party_size int not null check (party_size between 1 and 50),
    phone text,
    notes text,
    reserved_for timestamptz not null,
    status text not null default 'booked' check (status in ('booked', 'arrived', 'cancelled')),
    created_at timestamptz not null default now()
);

alter table servers enable row level security;
alter table parties enable row level security;
alter table reservations enable row level security;

grant all on servers, parties, reservations to service_role;

insert into servers (name) values ('Server 1'), ('Server 2'), ('Server 3'), ('Server 4')
on conflict (name) do nothing;
