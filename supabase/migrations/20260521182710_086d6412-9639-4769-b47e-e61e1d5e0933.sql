
-- ============ CATEGORIES ============
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.categories enable row level security;
create trigger trg_categories_updated before update on public.categories for each row execute function public.update_updated_at_column();

-- ============ COURSES ============
create type public.course_status as enum ('draft','pending','published','archived');
create type public.course_level as enum ('beginner','intermediate','advanced');

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  subtitle text,
  description text,
  thumbnail_url text,
  trailer_url text,
  price numeric(10,2) not null default 0,
  sale_price numeric(10,2),
  currency text not null default 'BDT',
  level public.course_level not null default 'beginner',
  language text not null default 'bn',
  duration_minutes int not null default 0,
  status public.course_status not null default 'draft',
  category_id uuid references public.categories(id) on delete set null,
  instructor_id uuid not null,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_courses_instructor on public.courses(instructor_id);
create index idx_courses_status on public.courses(status);
alter table public.courses enable row level security;
create trigger trg_courses_updated before update on public.courses for each row execute function public.update_updated_at_column();

-- ============ COURSE SECTIONS ============
create table public.course_sections (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_sections_course on public.course_sections(course_id);
alter table public.course_sections enable row level security;
create trigger trg_sections_updated before update on public.course_sections for each row execute function public.update_updated_at_column();

-- ============ LESSONS ============
create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  section_id uuid not null references public.course_sections(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  content text,
  video_url text,
  duration_seconds int not null default 0,
  sort_order int not null default 0,
  is_free_preview boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_lessons_section on public.lessons(section_id);
create index idx_lessons_course on public.lessons(course_id);
alter table public.lessons enable row level security;
create trigger trg_lessons_updated before update on public.lessons for each row execute function public.update_updated_at_column();

-- ============ ENROLLMENTS ============
create table public.enrollments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  course_id uuid not null references public.courses(id) on delete cascade,
  enrolled_at timestamptz not null default now(),
  completed_at timestamptz,
  progress_percent int not null default 0,
  unique(user_id, course_id)
);
create index idx_enrollments_user on public.enrollments(user_id);
create index idx_enrollments_course on public.enrollments(course_id);
alter table public.enrollments enable row level security;

-- ============ HELPERS (now that tables exist) ============
create or replace function public.owns_course(_user_id uuid, _course_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.courses where id = _course_id and instructor_id = _user_id)
$$;

create or replace function public.is_enrolled(_user_id uuid, _course_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.enrollments where user_id = _user_id and course_id = _course_id)
$$;

revoke execute on function public.owns_course(uuid,uuid) from public, anon, authenticated;
revoke execute on function public.is_enrolled(uuid,uuid) from public, anon, authenticated;

-- ============ POLICIES (after helpers) ============
create policy "categories public read" on public.categories for select using (true);
create policy "categories admin all" on public.categories for all using (has_role(auth.uid(),'admin')) with check (has_role(auth.uid(),'admin'));

create policy "courses public read published" on public.courses for select using (status='published' or instructor_id=auth.uid() or has_role(auth.uid(),'admin') or has_role(auth.uid(),'moderator'));
create policy "courses instructor insert" on public.courses for insert with check (instructor_id=auth.uid() and (has_role(auth.uid(),'instructor') or has_role(auth.uid(),'admin')));
create policy "courses instructor update" on public.courses for update using (instructor_id=auth.uid() or has_role(auth.uid(),'admin'));
create policy "courses admin delete" on public.courses for delete using (has_role(auth.uid(),'admin'));

create policy "sections read" on public.course_sections for select using (
  exists(select 1 from public.courses c where c.id=course_id and (c.status='published' or c.instructor_id=auth.uid() or has_role(auth.uid(),'admin')))
);
create policy "sections instructor write" on public.course_sections for all using (public.owns_course(auth.uid(),course_id) or has_role(auth.uid(),'admin')) with check (public.owns_course(auth.uid(),course_id) or has_role(auth.uid(),'admin'));

create policy "lessons read meta" on public.lessons for select using (
  exists(select 1 from public.courses c where c.id=course_id and (c.status='published' or c.instructor_id=auth.uid() or has_role(auth.uid(),'admin')))
);
create policy "lessons instructor write" on public.lessons for all using (public.owns_course(auth.uid(),course_id) or has_role(auth.uid(),'admin')) with check (public.owns_course(auth.uid(),course_id) or has_role(auth.uid(),'admin'));

create policy "enrollments self read" on public.enrollments for select using (user_id=auth.uid() or public.owns_course(auth.uid(),course_id) or has_role(auth.uid(),'admin'));
create policy "enrollments self insert" on public.enrollments for insert with check (user_id=auth.uid());
create policy "enrollments self update" on public.enrollments for update using (user_id=auth.uid() or has_role(auth.uid(),'admin'));
create policy "enrollments admin delete" on public.enrollments for delete using (has_role(auth.uid(),'admin'));

-- ============ LESSON PROGRESS ============
create table public.lesson_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  completed_at timestamptz,
  last_position_seconds int not null default 0,
  updated_at timestamptz not null default now(),
  unique(user_id, lesson_id)
);
create index idx_lp_user on public.lesson_progress(user_id);
alter table public.lesson_progress enable row level security;
create policy "lp self all" on public.lesson_progress for all using (user_id=auth.uid() or public.owns_course(auth.uid(),course_id) or has_role(auth.uid(),'admin')) with check (user_id=auth.uid());
create trigger trg_lp_updated before update on public.lesson_progress for each row execute function public.update_updated_at_column();

-- ============ CERTIFICATES ============
create table public.certificates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  course_id uuid not null references public.courses(id) on delete cascade,
  certificate_number text not null unique,
  issued_at timestamptz not null default now()
);
alter table public.certificates enable row level security;
create policy "certs self read" on public.certificates for select using (user_id=auth.uid() or public.owns_course(auth.uid(),course_id) or has_role(auth.uid(),'admin'));
create policy "certs admin write" on public.certificates for all using (has_role(auth.uid(),'admin')) with check (has_role(auth.uid(),'admin'));

-- ============ ASSIGNMENTS ============
create table public.assignments (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  description text,
  due_at timestamptz,
  max_score int not null default 100,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.assignments enable row level security;
create policy "assign read" on public.assignments for select using (
  public.is_enrolled(auth.uid(),course_id) or public.owns_course(auth.uid(),course_id) or has_role(auth.uid(),'admin')
);
create policy "assign instructor write" on public.assignments for all using (public.owns_course(auth.uid(),course_id) or has_role(auth.uid(),'admin')) with check (public.owns_course(auth.uid(),course_id) or has_role(auth.uid(),'admin'));
create trigger trg_assign_updated before update on public.assignments for each row execute function public.update_updated_at_column();

-- ============ ASSIGNMENT SUBMISSIONS ============
create table public.assignment_submissions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments(id) on delete cascade,
  user_id uuid not null,
  content text,
  file_url text,
  score int,
  feedback text,
  submitted_at timestamptz not null default now(),
  graded_at timestamptz,
  updated_at timestamptz not null default now()
);
create index idx_subs_assignment on public.assignment_submissions(assignment_id);
alter table public.assignment_submissions enable row level security;
create policy "subs self read" on public.assignment_submissions for select using (
  user_id=auth.uid() or has_role(auth.uid(),'admin')
  or exists(select 1 from public.assignments a join public.courses c on c.id=a.course_id where a.id=assignment_id and c.instructor_id=auth.uid())
);
create policy "subs self insert" on public.assignment_submissions for insert with check (
  user_id=auth.uid() and exists(select 1 from public.assignments a where a.id=assignment_id and public.is_enrolled(auth.uid(),a.course_id))
);
create policy "subs update" on public.assignment_submissions for update using (
  user_id=auth.uid() or has_role(auth.uid(),'admin')
  or exists(select 1 from public.assignments a join public.courses c on c.id=a.course_id where a.id=assignment_id and c.instructor_id=auth.uid())
);
create trigger trg_subs_updated before update on public.assignment_submissions for each row execute function public.update_updated_at_column();

-- ============ DISCUSSIONS ============
create table public.discussions (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  lesson_id uuid references public.lessons(id) on delete cascade,
  user_id uuid not null,
  title text not null,
  body text not null,
  is_pinned boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.discussions enable row level security;
create policy "disc read" on public.discussions for select using (
  public.is_enrolled(auth.uid(),course_id) or public.owns_course(auth.uid(),course_id) or has_role(auth.uid(),'admin') or has_role(auth.uid(),'moderator')
);
create policy "disc insert" on public.discussions for insert with check (
  user_id=auth.uid() and (public.is_enrolled(auth.uid(),course_id) or public.owns_course(auth.uid(),course_id))
);
create policy "disc update" on public.discussions for update using (user_id=auth.uid() or public.owns_course(auth.uid(),course_id) or has_role(auth.uid(),'admin') or has_role(auth.uid(),'moderator'));
create policy "disc delete" on public.discussions for delete using (user_id=auth.uid() or has_role(auth.uid(),'admin') or has_role(auth.uid(),'moderator'));
create trigger trg_disc_updated before update on public.discussions for each row execute function public.update_updated_at_column();

create table public.discussion_replies (
  id uuid primary key default gen_random_uuid(),
  discussion_id uuid not null references public.discussions(id) on delete cascade,
  user_id uuid not null,
  body text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.discussion_replies enable row level security;
create policy "dr read" on public.discussion_replies for select using (
  exists(select 1 from public.discussions d where d.id=discussion_id and (public.is_enrolled(auth.uid(),d.course_id) or public.owns_course(auth.uid(),d.course_id) or has_role(auth.uid(),'admin') or has_role(auth.uid(),'moderator')))
);
create policy "dr insert" on public.discussion_replies for insert with check (
  user_id=auth.uid() and exists(select 1 from public.discussions d where d.id=discussion_id and (public.is_enrolled(auth.uid(),d.course_id) or public.owns_course(auth.uid(),d.course_id)))
);
create policy "dr update" on public.discussion_replies for update using (user_id=auth.uid() or has_role(auth.uid(),'admin') or has_role(auth.uid(),'moderator'));
create policy "dr delete" on public.discussion_replies for delete using (user_id=auth.uid() or has_role(auth.uid(),'admin') or has_role(auth.uid(),'moderator'));
create trigger trg_dr_updated before update on public.discussion_replies for each row execute function public.update_updated_at_column();

-- ============ COMMENTS ============
create type public.comment_status as enum ('visible','hidden','flagged');
create table public.comments (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null,
  entity_id uuid not null,
  user_id uuid not null,
  body text not null,
  status public.comment_status not null default 'visible',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_comments_entity on public.comments(entity_type, entity_id);
alter table public.comments enable row level security;
create policy "comments read visible" on public.comments for select using (status='visible' or user_id=auth.uid() or has_role(auth.uid(),'admin') or has_role(auth.uid(),'moderator'));
create policy "comments insert auth" on public.comments for insert with check (user_id=auth.uid());
create policy "comments update" on public.comments for update using (user_id=auth.uid() or has_role(auth.uid(),'admin') or has_role(auth.uid(),'moderator'));
create policy "comments delete" on public.comments for delete using (user_id=auth.uid() or has_role(auth.uid(),'admin') or has_role(auth.uid(),'moderator'));
create trigger trg_comments_updated before update on public.comments for each row execute function public.update_updated_at_column();

-- ============ LIVE CLASSES ============
create type public.live_status as enum ('scheduled','live','ended','cancelled');
create table public.live_classes (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  instructor_id uuid not null,
  title text not null,
  description text,
  scheduled_at timestamptz not null,
  duration_minutes int not null default 60,
  meeting_url text,
  status public.live_status not null default 'scheduled',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.live_classes enable row level security;
create policy "live read" on public.live_classes for select using (
  public.is_enrolled(auth.uid(),course_id) or public.owns_course(auth.uid(),course_id) or has_role(auth.uid(),'admin')
);
create policy "live instructor write" on public.live_classes for all using (instructor_id=auth.uid() or has_role(auth.uid(),'admin')) with check (instructor_id=auth.uid() or has_role(auth.uid(),'admin'));
create trigger trg_live_updated before update on public.live_classes for each row execute function public.update_updated_at_column();

-- ============ COUPONS ============
create type public.discount_type as enum ('percent','fixed');
create table public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  discount_type public.discount_type not null default 'percent',
  discount_value numeric(10,2) not null,
  max_uses int,
  used_count int not null default 0,
  expires_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.coupons enable row level security;
create policy "coupons admin all" on public.coupons for all using (has_role(auth.uid(),'admin')) with check (has_role(auth.uid(),'admin'));
create trigger trg_coupons_updated before update on public.coupons for each row execute function public.update_updated_at_column();

-- ============ ORDERS ============
create type public.order_status as enum ('pending','paid','failed','refunded','cancelled');
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  total numeric(10,2) not null default 0,
  currency text not null default 'BDT',
  status public.order_status not null default 'pending',
  payment_provider text,
  payment_ref text,
  coupon_id uuid references public.coupons(id) on delete set null,
  placed_at timestamptz not null default now(),
  paid_at timestamptz,
  updated_at timestamptz not null default now()
);
create index idx_orders_user on public.orders(user_id);
alter table public.orders enable row level security;
create policy "orders self read" on public.orders for select using (user_id=auth.uid() or has_role(auth.uid(),'admin'));
create policy "orders self insert" on public.orders for insert with check (user_id=auth.uid());
create policy "orders admin update" on public.orders for update using (has_role(auth.uid(),'admin'));
create policy "orders admin delete" on public.orders for delete using (has_role(auth.uid(),'admin'));
create trigger trg_orders_updated before update on public.orders for each row execute function public.update_updated_at_column();

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete restrict,
  unit_price numeric(10,2) not null,
  quantity int not null default 1,
  created_at timestamptz not null default now()
);
alter table public.order_items enable row level security;
create policy "oi self read" on public.order_items for select using (
  exists(select 1 from public.orders o where o.id=order_id and (o.user_id=auth.uid() or has_role(auth.uid(),'admin')))
);
create policy "oi self insert" on public.order_items for insert with check (
  exists(select 1 from public.orders o where o.id=order_id and o.user_id=auth.uid())
);
create policy "oi admin write" on public.order_items for all using (has_role(auth.uid(),'admin')) with check (has_role(auth.uid(),'admin'));

-- ============ REFUNDS ============
create type public.refund_status as enum ('requested','approved','rejected','processed');
create table public.refunds (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  user_id uuid not null,
  amount numeric(10,2) not null,
  reason text,
  status public.refund_status not null default 'requested',
  processed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.refunds enable row level security;
create policy "refunds self read" on public.refunds for select using (user_id=auth.uid() or has_role(auth.uid(),'admin'));
create policy "refunds self insert" on public.refunds for insert with check (user_id=auth.uid());
create policy "refunds admin update" on public.refunds for update using (has_role(auth.uid(),'admin'));
create trigger trg_refunds_updated before update on public.refunds for each row execute function public.update_updated_at_column();

-- ============ BLOG ============
create type public.post_status as enum ('draft','published','archived');
create table public.blog_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.blog_categories enable row level security;
create policy "blog cat read" on public.blog_categories for select using (true);
create policy "blog cat admin" on public.blog_categories for all using (has_role(auth.uid(),'admin') or has_role(auth.uid(),'moderator')) with check (has_role(auth.uid(),'admin') or has_role(auth.uid(),'moderator'));
create trigger trg_bc_updated before update on public.blog_categories for each row execute function public.update_updated_at_column();

create table public.blog_posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  excerpt text,
  content text,
  cover_image_url text,
  author_id uuid not null,
  category_id uuid references public.blog_categories(id) on delete set null,
  status public.post_status not null default 'draft',
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_posts_status on public.blog_posts(status);
alter table public.blog_posts enable row level security;
create policy "posts read" on public.blog_posts for select using (status='published' or author_id=auth.uid() or has_role(auth.uid(),'admin') or has_role(auth.uid(),'moderator'));
create policy "posts insert" on public.blog_posts for insert with check (author_id=auth.uid() and (has_role(auth.uid(),'admin') or has_role(auth.uid(),'moderator') or has_role(auth.uid(),'instructor')));
create policy "posts update" on public.blog_posts for update using (author_id=auth.uid() or has_role(auth.uid(),'admin') or has_role(auth.uid(),'moderator'));
create policy "posts delete" on public.blog_posts for delete using (author_id=auth.uid() or has_role(auth.uid(),'admin'));
create trigger trg_posts_updated before update on public.blog_posts for each row execute function public.update_updated_at_column();

-- ============ TESTIMONIALS ============
create table public.testimonials (
  id uuid primary key default gen_random_uuid(),
  author_name text not null,
  author_role text,
  avatar_url text,
  body text not null,
  rating int not null default 5,
  is_featured boolean not null default false,
  is_visible boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.testimonials enable row level security;
create policy "test read visible" on public.testimonials for select using (is_visible or has_role(auth.uid(),'admin'));
create policy "test admin write" on public.testimonials for all using (has_role(auth.uid(),'admin')) with check (has_role(auth.uid(),'admin'));
create trigger trg_test_updated before update on public.testimonials for each row execute function public.update_updated_at_column();

-- ============ ANNOUNCEMENTS ============
create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  audience text not null default 'all',
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.announcements enable row level security;
create policy "ann read active" on public.announcements for select using (is_active or has_role(auth.uid(),'admin'));
create policy "ann admin write" on public.announcements for all using (has_role(auth.uid(),'admin')) with check (has_role(auth.uid(),'admin'));
create trigger trg_ann_updated before update on public.announcements for each row execute function public.update_updated_at_column();

-- ============ PAGES ============
create table public.pages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  content text,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.pages enable row level security;
create policy "pages read" on public.pages for select using (is_published or has_role(auth.uid(),'admin'));
create policy "pages admin write" on public.pages for all using (has_role(auth.uid(),'admin')) with check (has_role(auth.uid(),'admin'));
create trigger trg_pages_updated before update on public.pages for each row execute function public.update_updated_at_column();

-- ============ USPS ============
create table public.usps (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  icon text,
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.usps enable row level security;
create policy "usps read" on public.usps for select using (is_active or has_role(auth.uid(),'admin'));
create policy "usps admin write" on public.usps for all using (has_role(auth.uid(),'admin')) with check (has_role(auth.uid(),'admin'));
create trigger trg_usps_updated before update on public.usps for each row execute function public.update_updated_at_column();

-- ============ HOMEPAGE SECTIONS ============
create table public.homepage_sections (
  id uuid primary key default gen_random_uuid(),
  section_key text not null unique,
  title text,
  payload jsonb not null default '{}'::jsonb,
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.homepage_sections enable row level security;
create policy "hs read" on public.homepage_sections for select using (is_active or has_role(auth.uid(),'admin'));
create policy "hs admin write" on public.homepage_sections for all using (has_role(auth.uid(),'admin')) with check (has_role(auth.uid(),'admin'));
create trigger trg_hs_updated before update on public.homepage_sections for each row execute function public.update_updated_at_column();

-- ============ SUPPORT ============
create type public.ticket_status as enum ('open','pending','resolved','closed');
create type public.ticket_priority as enum ('low','normal','high','urgent');
create table public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  subject text not null,
  message text not null,
  status public.ticket_status not null default 'open',
  priority public.ticket_priority not null default 'normal',
  assigned_to uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.support_tickets enable row level security;
create policy "tickets self read" on public.support_tickets for select using (user_id=auth.uid() or has_role(auth.uid(),'admin') or has_role(auth.uid(),'moderator'));
create policy "tickets self insert" on public.support_tickets for insert with check (user_id=auth.uid());
create policy "tickets update" on public.support_tickets for update using (user_id=auth.uid() or has_role(auth.uid(),'admin') or has_role(auth.uid(),'moderator'));
create trigger trg_tickets_updated before update on public.support_tickets for each row execute function public.update_updated_at_column();

create table public.support_replies (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.support_tickets(id) on delete cascade,
  user_id uuid not null,
  body text not null,
  is_staff boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.support_replies enable row level security;
create policy "sr read" on public.support_replies for select using (
  exists(select 1 from public.support_tickets t where t.id=ticket_id and (t.user_id=auth.uid() or has_role(auth.uid(),'admin') or has_role(auth.uid(),'moderator')))
);
create policy "sr insert" on public.support_replies for insert with check (
  user_id=auth.uid() and exists(select 1 from public.support_tickets t where t.id=ticket_id and (t.user_id=auth.uid() or has_role(auth.uid(),'admin') or has_role(auth.uid(),'moderator')))
);

-- ============ SETTINGS ============
create table public.settings (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  value jsonb not null default '{}'::jsonb,
  description text,
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.settings enable row level security;
create policy "settings public read" on public.settings for select using (is_public or has_role(auth.uid(),'admin'));
create policy "settings admin write" on public.settings for all using (has_role(auth.uid(),'admin')) with check (has_role(auth.uid(),'admin'));
create trigger trg_settings_updated before update on public.settings for each row execute function public.update_updated_at_column();
