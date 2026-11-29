-- STRIPE : achats, remboursement, e-mail. PROPOSÉ, PAS APPLIQUÉ. À coller après schema.sql, une fois les droits
-- des crédits accordés (ceux des achats sont dans DROITS.md). Peut être relancé sans risque. Testé par `just sql` (tests/stripe.sql).
-- Retrait, qui efface les achats enregistrés :
--   drop function public.record_purchase, public.set_purchase_refund, public.claim_purchase_email, public.set_purchase_email, public.report_state, public.unlock_report; drop table public.purchase_reports, public.purchases;

-- Un paiement reçu, remboursé aussitôt. Ni carte, ni nom, ni adresse, ni e-mail : ils restent chez Stripe.
-- Un compte supprimé laisse l'achat, sans lien avec lui chez nous : c'est une pièce comptable. Stripe garde le numéro du
-- compte (client_reference_id) avec la session, dont `session_id` reste ici : durée à décider.
create table if not exists public.purchases (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid references auth.users (id) on delete set null,
  offer         smallint not null check (offer in (1, 2, 3)), -- nombre de rapports
  amount_cents  integer not null check (amount_cents > 0),    -- en euros, montant reçu par Stripe
  test_mode     boolean not null,
  session_id    text not null unique check (session_id ~ '^cs_(test|live)_[A-Za-z0-9]{1,200}$'),
  -- payé ; remboursement demandé, sans réponse ; accepté, en attente ; abouti ; échoué.
  status        text not null default 'paid' check (status in ('paid', 'refund_requested', 'refund_pending', 'refunded', 'refund_failed')),
  refund_failures integer not null default 0,
  -- unknown : Brevo n'a pas répondu clairement, l'e-mail n'est jamais renvoyé seul.
  email_status  text not null default 'none' check (email_status in ('none', 'sending', 'sent', 'failed', 'unknown', 'no_account')),
  -- « À traiter » : vrai aussi pendant les quelques secondes du traitement.
  needs_action  boolean not null generated always as (status not in ('refund_pending', 'refunded') or email_status not in ('sent', 'no_account')) stored,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint purchases_mode check (test_mode = (session_id like 'cs\_test\_%'))
);
create index if not exists purchases_user_id on public.purchases (user_id);

-- Rapports ouverts avec ces achats : une empreinte du bien, jamais son adresse. Partent avec le compte.
create table if not exists public.purchase_reports (
  user_id      uuid not null references auth.users (id) on delete cascade,
  ref          text not null check (ref ~ '^[0-9a-f]{64}$'),
  purchase_id  uuid not null references public.purchases (id) on delete cascade,
  created_at   timestamptz not null default now(),
  primary key (user_id, ref)
);
create index if not exists purchase_reports_purchase_id on public.purchase_reports (purchase_id);

alter table public.purchases        enable row level security;
alter table public.purchase_reports enable row level security;
-- Personne n'écrit directement, pas même la clé secrète : elle passe par les quatre fonctions du webhook.
revoke all on public.purchases, public.purchase_reports from public, anon, authenticated, service_role;
grant select on public.purchases to authenticated;

drop policy if exists "purchases select own" on public.purchases;
create policy "purchases select own" on public.purchases for select to authenticated
  using (user_id = (select auth.uid()));
drop policy if exists "purchases select admins" on public.purchases;
create policy "purchases select admins" on public.purchases for select to authenticated
  using ((select public.is_admin()));

-- ---------- Le webhook (clé secrète) seul ----------

-- Enregistre un paiement reçu. Une session déjà enregistrée ne change pas : Stripe peut répéter le même événement.
create or replace function public.record_purchase(session text, buyer uuid, reports integer, cents integer, live boolean,
                                                  out status text, out refund_failures integer)
language plpgsql volatile security definer set search_path = ''
as $$
begin
  insert into public.purchases (user_id, offer, amount_cents, test_mode, session_id)
  values ((select u.id from auth.users u where u.id = buyer), reports, cents, not live, session)
  on conflict (session_id) do nothing;
  select p.status, p.refund_failures into status, refund_failures from public.purchases p where p.session_id = session;
end $$;

-- État du remboursement. Une réponse en retard ne recule jamais : demandé < en attente < abouti. Un échec peut suivre
-- tout état ; seule une nouvelle demande en sort. Faux : session inconnue.
create or replace function public.set_purchase_refund(session text, outcome text) returns boolean
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if outcome not in ('refund_requested', 'refund_pending', 'refunded', 'refund_failed') or outcome is null then
    raise exception 'etat_inconnu' using errcode = '22023';
  end if;
  update public.purchases p set status = outcome, updated_at = now(),
         refund_failures = p.refund_failures + (outcome = 'refund_failed')::integer
  where p.session_id = session and case outcome
    when 'refund_requested' then p.status in ('paid', 'refund_failed')
    when 'refund_pending'   then p.status in ('paid', 'refund_requested')
    when 'refunded'         then p.status in ('paid', 'refund_requested', 'refund_pending')
    else p.status <> 'refund_failed' end;
  return exists (select 1 from public.purchases p where p.session_id = session);
end $$;

-- Réserve l'envoi de l'e-mail et rend l'adresse du compte. Une seule réservation gagne, et seulement après un
-- remboursement accepté. Rien à envoyer : aucune ligne. Compte supprimé : noté, rien à envoyer.
create or replace function public.claim_purchase_email(session text) returns table (id uuid, email text)
language plpgsql volatile security definer set search_path = ''
as $$
begin
  return query
    update public.purchases p set email_status = 'sending', updated_at = now()
    from auth.users u
    where p.session_id = session and p.status in ('refund_pending', 'refunded') and p.email_status in ('none', 'failed')
      and u.id = p.user_id and u.email <> ''
    returning p.id, u.email::text;
  if not found then
    update public.purchases p set email_status = 'no_account', updated_at = now()
    where p.session_id = session and p.status in ('refund_pending', 'refunded') and p.email_status in ('none', 'failed')
      and not exists (select 1 from auth.users u where u.id = p.user_id and u.email <> '');
  end if;
end $$;

create or replace function public.set_purchase_email(session text, outcome text) returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if outcome not in ('sent', 'failed', 'unknown') or outcome is null then
    raise exception 'etat_inconnu' using errcode = '22023';
  end if;
  update public.purchases p set email_status = outcome, updated_at = now()
  where p.session_id = session and p.email_status = 'sending';
end $$;

revoke all on function public.record_purchase(text, uuid, integer, integer, boolean), public.set_purchase_refund(text, text),
  public.claim_purchase_email(text), public.set_purchase_email(text, text) from public, anon, authenticated;
grant execute on function public.record_purchase(text, uuid, integer, integer, boolean), public.set_purchase_refund(text, text),
  public.claim_purchase_email(text), public.set_purchase_email(text, text) to service_role;

-- ---------- Le compte connecté, pour lui-même ----------
-- CRÉDITS : un achat de N rapports donne N crédits, sans autre compteur : `offer`, moins les lignes de purchase_reports.
-- Un crédit ouvre un bien, une fois par compte, sans date de fin. Le rapport ouvert le reste. Un remboursement, abouti ou
-- non, ne reprend ni crédit ni rapport : le produit est offert. Seul un paiement reçu par le webhook en donne : ni un compte,
-- ni un admin. Supprimer son compte les efface.

-- Ce rapport est-il déjà ouvert, et combien de rapports reste-t-il à l'appelant ? Remboursé ou non : il est offert.
-- Un achat de test n'ouvre rien, sauf à un admin : les cartes de test sont publiques.
create or replace function public.report_state(report text, out unlocked boolean, out remaining integer)
language sql stable security definer set search_path = ''
as $$
  with mine as (
    select p.id, p.offer from public.purchases p
    where p.user_id = auth.uid() and (not p.test_mode or public.is_admin())
  )
  select exists (select 1 from public.purchase_reports r join mine m on m.id = r.purchase_id
                 where r.user_id = auth.uid() and r.ref = report),
         (coalesce((select sum(m.offer) from mine m), 0)
          - (select count(*) from public.purchase_reports r join mine m on m.id = r.purchase_id))::integer
$$;

-- Ouvre un rapport avec le plus ancien achat qui en a encore. Faux s'il n'en reste pas. Rejouable sans rien consommer.
create or replace function public.unlock_report(report text) returns boolean
language plpgsql volatile security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  source uuid;
begin
  if me is null then
    raise exception 'compte_requis' using errcode = '42501';
  end if;
  -- Verrou par compte : deux onglets ne dépensent pas deux fois le même rapport.
  perform pg_advisory_xact_lock(hashtextextended('public.purchases ' || me, 0));
  if (select s.unlocked from public.report_state(report) s) then
    return true;
  end if;
  select p.id into source from public.purchases p
  where p.user_id = me and (not p.test_mode or public.is_admin())
    and (select count(*) from public.purchase_reports r where r.purchase_id = p.id) < p.offer
  order by p.created_at, p.id limit 1;
  if source is null then
    return false;
  end if;
  -- Déjà ouvert par un achat de test, du temps où l'on était admin : il passe à cet achat.
  insert into public.purchase_reports (user_id, ref, purchase_id) values (me, report, source)
  on conflict (user_id, ref) do update set purchase_id = excluded.purchase_id, created_at = now();
  return true;
end $$;

revoke all on function public.report_state(text), public.unlock_report(text) from public, anon, authenticated, service_role;
grant execute on function public.report_state(text), public.unlock_report(text) to authenticated;
