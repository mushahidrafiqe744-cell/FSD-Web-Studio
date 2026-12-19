-- =============================================================================
-- FSD Web Studio — Supabase PostgreSQL Schema & Row Level Security (RLS)
-- Paste this entire file into: Supabase Dashboard -> SQL Editor -> Run
-- =============================================================================

create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. Projects
-- -----------------------------------------------------------------------------
create table if not exists public.projects (
  id text primary key,
  title text not null check (char_length(title) between 2 and 140),
  category text not null check (char_length(category) between 1 and 80),
  thumbnail text not null,
  description text not null check (char_length(description) between 10 and 600),
  overview text not null,
  highlights text[] not null default '{}',
  tech_stack text[] not null default '{}',
  live_demo_url text,
  year text,
  badge_tag text,
  price_tag text,
  preview_headline text not null,
  preview_subheadline text not null,
  is_sample boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.projects enable row level security;

drop policy if exists "Public can view projects" on public.projects;
create policy "Public can view projects"
  on public.projects
  for select
  to anon, authenticated
  using (true);

-- -----------------------------------------------------------------------------
-- 2. Team Members (public showcase profiles)
-- -----------------------------------------------------------------------------
create table if not exists public.team_members (
  id text primary key,
  full_name text not null check (char_length(full_name) between 2 and 120),
  job_title text not null check (char_length(job_title) between 2 and 120),
  specialty text,
  bio text not null check (char_length(bio) between 10 and 800),
  skills text[] not null default '{}',
  photo_url text,
  linkedin_url text,
  github_url text,
  portfolio_url text,
  secondary_url text,
  secondary_type text check (secondary_type is null or secondary_type in ('github', 'portfolio')),
  is_featured boolean not null default false,
  is_visible boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.team_members enable row level security;

drop policy if exists "Public can view visible team members" on public.team_members;
create policy "Public can view visible team members"
  on public.team_members
  for select
  to anon, authenticated
  using (is_visible = true);

-- -----------------------------------------------------------------------------
-- 3. Team Accounts (server-only via SUPABASE_SERVICE_ROLE_KEY)
-- -----------------------------------------------------------------------------
create table if not exists public.team_accounts (
  id text primary key,
  email text not null unique,
  password_hash text not null,
  member_id text not null references public.team_members(id) on delete cascade,
  full_name text not null,
  job_title text not null,
  created_at timestamptz not null default now()
);

alter table public.team_accounts enable row level security;

drop policy if exists "Deny direct client access to team_accounts" on public.team_accounts;
create policy "Deny direct client access to team_accounts"
  on public.team_accounts
  for all
  to anon, authenticated
  using (false)
  with check (false);

-- -----------------------------------------------------------------------------
-- 4. Biometric Devices (server-only hashed device tokens)
-- -----------------------------------------------------------------------------
create table if not exists public.biometric_devices (
  id text primary key,
  token_hash text not null unique,
  role text not null default 'admin' check (role in ('admin', 'member')),
  account_id text references public.team_accounts(id) on delete cascade,
  member_id text references public.team_members(id) on delete cascade,
  account_label text not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);

alter table public.biometric_devices enable row level security;

drop policy if exists "Deny direct client access to biometric_devices" on public.biometric_devices;
create policy "Deny direct client access to biometric_devices"
  on public.biometric_devices
  for all
  to anon, authenticated
  using (false)
  with check (false);

-- -----------------------------------------------------------------------------
-- 5. Client Inquiries / Project Orders
-- -----------------------------------------------------------------------------
create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(),
  order_code text not null unique,
  name text not null check (char_length(name) between 2 and 120),
  email text not null check (char_length(email) between 5 and 160),
  whatsapp text not null check (char_length(whatsapp) between 7 and 40),
  business_name text not null check (char_length(business_name) between 2 and 140),
  project_type text not null check (char_length(project_type) between 1 and 100),
  budget text not null check (char_length(budget) between 1 and 80),
  description text not null check (char_length(description) between 15 and 4000),
  selected_scopes text[] not null default '{}',
  created_at timestamptz not null default now()
);

alter table public.inquiries enable row level security;

drop policy if exists "Public can submit inquiries" on public.inquiries;
create policy "Public can submit inquiries"
  on public.inquiries
  for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Deny direct client reads of inquiries" on public.inquiries;
create policy "Deny direct client reads of inquiries"
  on public.inquiries
  for select
  to anon, authenticated
  using (false);

-- -----------------------------------------------------------------------------
-- 6. Studio Settings (server-only admin passcode hash, etc.)
-- -----------------------------------------------------------------------------
create table if not exists public.studio_settings (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);

alter table public.studio_settings enable row level security;

drop policy if exists "Deny direct client access to studio_settings" on public.studio_settings;
create policy "Deny direct client access to studio_settings"
  on public.studio_settings
  for all
  to anon, authenticated
  using (false)
  with check (false);

-- -----------------------------------------------------------------------------
-- 6b. Team Applications (Pending Approval — CV, Photo, Phone, Portfolio)
-- -----------------------------------------------------------------------------
create table if not exists public.team_applications (
  id text primary key,
  full_name text not null check (char_length(full_name) between 2 and 120),
  email text not null check (char_length(email) between 5 and 160),
  phone text not null check (char_length(phone) between 7 and 40),
  job_title text not null check (char_length(job_title) between 2 and 120),
  specialty text,
  skills text[] not null default '{}',
  bio text not null check (char_length(bio) between 10 and 800),
  portfolio_url text not null,
  photo_url text not null,
  cv_file_name text not null,
  cv_mime_type text not null,
  cv_size_bytes integer not null check (cv_size_bytes > 0 and cv_size_bytes <= 4194304),
  cv_data_url text not null,
  password_hash text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  admin_note text,
  approved_member_id text references public.team_members(id) on delete set null,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

alter table public.team_applications enable row level security;

drop policy if exists "Public can submit team applications" on public.team_applications;
create policy "Public can submit team applications"
  on public.team_applications
  for insert
  to anon, authenticated
  with check (status = 'pending');

drop policy if exists "Deny direct client reads of team_applications" on public.team_applications;
create policy "Deny direct client reads of team_applications"
  on public.team_applications
  for select
  to anon, authenticated
  using (false);

drop policy if exists "Deny direct client updates of team_applications" on public.team_applications;
create policy "Deny direct client updates of team_applications"
  on public.team_applications
  for update
  to anon, authenticated
  using (false)
  with check (false);

drop policy if exists "Deny direct client deletes of team_applications" on public.team_applications;
create policy "Deny direct client deletes of team_applications"
  on public.team_applications
  for delete
  to anon, authenticated
  using (false);

-- -----------------------------------------------------------------------------
-- 7. Helpful Indexes & updated_at Trigger
-- -----------------------------------------------------------------------------
create index if not exists idx_projects_sort_order on public.projects (sort_order, created_at);
create index if not exists idx_team_members_sort_order on public.team_members (is_visible, sort_order);
create index if not exists idx_team_accounts_email on public.team_accounts (lower(email));
create index if not exists idx_team_applications_status on public.team_applications (status, created_at desc);
create index if not exists idx_inquiries_created_at on public.inquiries (created_at desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_projects_updated_at on public.projects;
create trigger trg_projects_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

drop trigger if exists trg_team_members_updated_at on public.team_members;
create trigger trg_team_members_updated_at
  before update on public.team_members
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 8. Seed Existing FSD Web Studio Projects & Team Members (idempotent)
-- -----------------------------------------------------------------------------
insert into public.projects (
  id, title, category, thumbnail, description, overview, highlights, tech_stack,
  live_demo_url, year, badge_tag, price_tag, preview_headline, preview_subheadline, is_sample, sort_order
) values
  (
    'al-quran-platform',
    'Al-Quran – The Divine Guidance',
    'Web Applications',
    '/assets/images/project_webapp_dashboard_1795607202327.jpg',
    'Modern digital Islamic platform and interactive Quran web application with surah navigation, translations, and clean typography.',
    'An elegant digital portal offering access to the Noble Quran with verse-by-verse recitation, translations, and spiritual reflection tools in a tranquil interface.',
    array['Complete Surah & Ayah navigation and reading view','Multi-language translation and audio recitation streaming','Minimalist reverent typography and accessible UI'],
    array['React','TypeScript','Tailwind CSS','Islamic Tech'],
    'https://al-quran-beryl.vercel.app/', '2024', 'Divine Guidance', 'Web Application',
    'Al-Quran – The Divine Guidance and Wisdom.',
    'Explore the holy text with crystal-clear typography and seamless navigation.', false, 1
  ),
  (
    'aqsa-ramzan-portfolio',
    'Aqsa Ramzan — Graphic Designer Portfolio',
    'Portfolio Websites',
    '/assets/images/project_portfolio_minimal_1795607202030.jpg',
    'Creative graphic designer & brand identity portfolio showcasing interactive case studies, client testimonials, and UI/UX work.',
    'Official portfolio of Aqsa Ramzan featuring logo design, brand identity systems, social media campaigns, print collateral, and digital presentation design.',
    array['Curated design case studies and client reviews','Custom logo marks, color theory, and visual brand kits','Smooth responsive motion layout engineered with precision'],
    array['React','TypeScript','Tailwind CSS','Brand & UI/UX'],
    'https://aqsa-ramzan-graphics-designer-portf-hazel.vercel.app/', '2024', 'Brand & UI/UX Studio', 'Full Stack',
    'Designing brands that people remember.',
    'Modern, clean, and memorable visual design and digital identities.', false, 2
  ),
  (
    'mba-academy-portal',
    'MBA Academy — Tuition & Student Portal',
    'Web Applications',
    '/assets/images/portfolio_fintech_platform_1795605205058.jpg',
    'All-in-one tuition academy management system with Supabase backend, student attendance tracking, fee records, and academic portals.',
    'Engineered to streamline academic administration with real-time student and teacher portals, fee management, and structured curriculum tracking.',
    array['Dedicated student, parent, and faculty portals','Supabase database integration for attendance and fee ledgers','Responsive dashboard optimized for mobile and desktop use'],
    array['React','TypeScript','Supabase','Tailwind CSS'],
    'https://mba-academy-6611-84sn.vercel.app/', '2024', 'EdTech Portal', 'Academy System',
    'All-in-One Tuition Academy Management System.',
    'Unified portals for students, educators, attendance, and fee administration.', false, 3
  ),
  (
    'aurelle-house-booking',
    'Aurelle House — Marrakech Retreat',
    'Business Websites',
    '/assets/images/about_studio_workspace_1795605206388.jpg',
    'Discover Aurelle House, a private retreat in the Marrakech Palmeraie. Thoughtful stays, exceptional dining, and a slower kind of luxury.',
    'High-end hospitality and sanctuary reservation portal designed for exclusive villa bookings, curated culinary experiences, and tranquil escapes.',
    array['Seamless room & villa reservation and booking engine','Immersive editorial imagery and architectural aesthetics','Private dining, spa, and personalized concierge scheduling'],
    array['React','TypeScript','Tailwind CSS','Hospitality'],
    'https://aurelle-house-booking.vercel.app/', '2024', 'Boutique Stays', 'Luxury Booking',
    'A quieter kind of extraordinary.',
    'Thoughtful stays, exceptional dining, and a slower kind of luxury.', false, 4
  ),
  (
    'quaid-day-tribute',
    '25 December — Quaid-e-Azam Day Tribute',
    'Web Applications',
    '/assets/images/portfolio_corporate_enterprise_1795605205814.jpg',
    'A premium, cinematic digital museum & interactive tribute commemorating the birth anniversary and visionary legacy of Quaid-e-Azam Muhammad Ali Jinnah.',
    'Cinematic archival tribute experience detailing the historic milestones, iconic speeches, rare photographs, and foundational values of the Father of the Nation.',
    array['Interactive historical timeline and archival speeches','Cinematic audio-visual storytelling with rich typography','Responsive high-performance digital museum layout'],
    array['React','TypeScript','Tailwind CSS','Digital Museum'],
    'https://25-december-quaid-e-azam-day-tribut.vercel.app/', '2024', 'Cinematic Tribute', 'Interactive Exhibit',
    'Commemorating the legacy of the Father of the Nation.',
    'An interactive digital museum honoring Quaid-e-Azam Muhammad Ali Jinnah.', false, 5
  ),
  (
    'we-versity-platform',
    'We-Versity Platform',
    'Web Applications',
    '/assets/images/service_uiux_design_1795692310972.jpg',
    'Software house and digital web agency platform built for showcasing interactive services, course discovery, and agency projects.',
    'Engineered with a clean React and Tailwind CSS architecture to deliver fast page loading, client onboarding workflows, and responsive digital workspaces.',
    array['Interactive agency showcase and client onboarding workflows','Clean navigation and responsive multi-device layout','Direct integration with modern web services'],
    array['React','TypeScript','Tailwind CSS','Web App'],
    'https://we-versity.vercel.app', '2024', 'Agency Portal', 'Live Vercel',
    'Empowering digital learning and modern web craft.',
    'Explore structured capabilities and interactive client workspaces.', false, 6
  ),
  (
    'aura-experience',
    'Aura Web Experience',
    'E-Commerce',
    '/assets/images/portfolio_ecommerce_store_1795605205063.jpg',
    'Luxe e-commerce storefront and inventory platform featuring curated collections, visual storytelling, and minimalist UI design.',
    'Created to showcase premium products and curated collections with refined typographic hierarchy, inventory tracking, and fluid motion interactions.',
    array['Luxe product catalog with live inventory management','Smooth responsive design and fast page rendering','Minimalist aesthetic engineered for brand impact'],
    array['React','TypeScript','Tailwind CSS','Motion'],
    'https://aura-delta-khaki.vercel.app', '2024', 'Luxe Storefront', 'E-Commerce',
    'Minimalist luxury storefront and inventory experience.',
    'Immersive digital commerce engineered with precision.', false, 7
  ),
  (
    'apna-bazaar-storefront',
    'Apna Bazaar Storefront',
    'E-Commerce',
    '/assets/images/project_ecommerce_botanical_1795607200381.jpg',
    'Feature-rich e-commerce marketplace and reselling platform designed for effortless product discovery and fast checkout.',
    'Built for high-volume retail browsing with category filtering, reselling tools, secure cart workflows, and responsive mobile shopping.',
    array['Extensive product catalog and category filtering','Streamlined cart and mobile-ready checkout flow','Optimized performance across all devices'],
    array['React','TypeScript','Tailwind CSS','E-Commerce'],
    'https://apna-bazaar-117vercelapp.vercel.app', '2024', 'Online Marketplace', 'E-Commerce',
    'Your trusted online shopping and reselling destination.',
    'Discover great products with instant search and smooth checkout.', false, 8
  ),
  (
    'raja-restaurant',
    'Raja Restaurant',
    'Business Websites',
    '/assets/images/portfolio_saas_landing_1795605206919.jpg',
    'Atmospheric culinary dining website showcasing gourmet menus, online reservation inquiries, and signature specialties.',
    'Designed for a distinguished culinary destination to highlight food aesthetics, chef recommendations, and frictionless online table reservations.',
    array['Interactive digital dining menu with category tabs','Direct table reservation and WhatsApp booking integration','Vibrant imagery and warm hospitality ambiance'],
    array['React','TypeScript','Tailwind CSS','Hospitality'],
    'https://raja-restaurant.vercel.app/', '2024', 'Dining & Menu', 'Hospitality',
    'Gourmet dining and authentic hospitality.',
    'Explore signature flavors, chef menus, and reserve your table online.', false, 9
  ),
  (
    'prime-drive-website',
    'Prime Drive Rentals',
    'Web Applications',
    '/assets/images/service_website_redesign_1795692312427.jpg',
    'Premium automotive booking and vehicle rental platform featuring dynamic fleet filters, transparent rates, and reservations.',
    'Engineered as a modern car rental portal with vehicle availability checks, pricing calculators, and responsive mobile booking flows.',
    array['Comprehensive vehicle fleet catalog with category filters','Instant rental calculator and reservation scheduling','Mobile-first responsive interface with verified security'],
    array['React','TypeScript','Tailwind CSS','Fleet Booking'],
    'https://prime-drive-website.vercel.app/', '2024', 'Fleet Booking', 'Web Application',
    'Next-generation luxury and business car rentals.',
    'Reserve your premium vehicle in minutes with clear rates and instant confirmation.', false, 10
  ),
  (
    'stratech-solutions',
    'Stratech Solutions',
    'Business Websites',
    '/assets/images/project_business_corporate_1795607201341.jpg',
    'Innovative engineering & construction corporate website with structured service tracks, project showcases, and client consultation funnels.',
    'Built for an engineering and construction enterprise to communicate technical capabilities, executive case studies, and corporate partnerships.',
    array['Clear engineering capabilities and project tracks','Executive consultation intake and client scheduling','Modern institutional design with authoritative typography'],
    array['React','TypeScript','Tailwind CSS','Corporate'],
    'https://stratech-theta.vercel.app/', '2024', 'Engineering Firm', 'Business Site',
    'Innovative Engineering & Construction.',
    'Advisory clarity, engineering discipline, and structural excellence.', false, 11
  )
on conflict (id) do nothing;

insert into public.team_members (
  id, full_name, job_title, specialty, bio, skills, photo_url, portfolio_url, is_featured, is_visible, sort_order
) values
  (
    'member-mushahid-hussain', 'Mushahid Hussain', 'UI/UX Designer & Backend Developer',
    'Interface Systems & Server Architecture',
    'Shapes intuitive user interfaces and engineers reliable backend APIs, databases, and scalable application logic.',
    array['UI/UX Design','Backend APIs','System Architecture'],
    '/assets/images/team_portrait_mushahid_custom.png',
    'https://mushahidhussain196.vercel.app/', true, true, 1
  )
on conflict (id) do nothing;
