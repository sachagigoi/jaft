-- Nombre de contenus par catégorie de niveau 1, calculé en base (évite la limite de 1000 lignes de PostgREST).
-- security_invoker : la vue applique la RLS de l'utilisateur qui l'interroge.
create view public.category_counts with (security_invoker = true) as
select top.id, top.owner_id, top.name, count(distinct ic.item_id)::int as item_count
from public.categories top
join public.categories sub on sub.parent_id = top.id
join public.item_categories ic on ic.category_id = sub.id
where top.parent_id is null
group by top.id, top.owner_id, top.name;

create index if not exists item_categories_category on public.item_categories (category_id);
