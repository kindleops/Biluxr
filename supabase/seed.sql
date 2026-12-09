-- Biluxr configuration seed.
--
-- Configuration only. No members, requests, providers or partner benefits are
-- seeded here: production screens must reflect reality. Development fixtures
-- live in the application's demo mode (src/lib/demo) and never touch this
-- database.

insert into public.markets (slug, name, region, timezone, currency, status, sort_order) values
  ('miami', 'Miami & South Florida', 'North America', 'America/New_York', 'USD', 'preparing', 10),
  ('new-york', 'New York', 'North America', 'America/New_York', 'USD', 'planned', 20),
  ('los-angeles', 'Los Angeles', 'North America', 'America/Los_Angeles', 'USD', 'planned', 30),
  ('aspen', 'Aspen', 'North America', 'America/Denver', 'USD', 'planned', 40),
  ('st-barts', 'St. Barthélemy', 'Caribbean', 'America/St_Barthelemy', 'EUR', 'planned', 50),
  ('london', 'London', 'Europe', 'Europe/London', 'GBP', 'planned', 60),
  ('paris', 'Paris', 'Europe', 'Europe/Paris', 'EUR', 'planned', 70),
  ('milan', 'Milan', 'Europe', 'Europe/Rome', 'EUR', 'planned', 80),
  ('monaco', 'Monaco', 'Europe', 'Europe/Monaco', 'EUR', 'planned', 90),
  ('ibiza', 'Ibiza', 'Europe', 'Europe/Madrid', 'EUR', 'planned', 100),
  ('mykonos', 'Mykonos', 'Europe', 'Europe/Athens', 'EUR', 'planned', 110),
  ('dubai', 'Dubai', 'Middle East', 'Asia/Dubai', 'AED', 'planned', 120),
  ('tokyo', 'Tokyo', 'Asia', 'Asia/Tokyo', 'JPY', 'planned', 130),
  ('singapore', 'Singapore', 'Asia', 'Asia/Singapore', 'SGD', 'planned', 140)
on conflict (slug) do nothing;

-- Fees are intentionally null: unpublished until the business sets them.
insert into public.membership_tiers (slug, name, description, annual_fee_minor, initiation_fee_minor, currency, invitation_allowance, is_active, sort_order) values
  ('membership', 'Membership', 'One relationship for every part of life that moves.', null, null, 'USD', 3, true, 10),
  ('private', 'Biluxr Private', 'A dedicated team for households and family offices.', null, null, 'USD', 5, false, 20)
on conflict (slug) do nothing;

-- Phase II: service depth for the public tier, and internal pricing
-- hypotheses for business modelling. Hypotheses are never public and never a
-- default tier (enforced by a check constraint and handle_new_user). Working
-- names; the brief's second tier name was replaced because it is on the brand's banned-word list.
update public.membership_tiers
   set positioning = 'The founding membership: one relationship for every part of life that moves.',
       service_depth = '[
         {"label": "Relationship", "value": "A named concierge, supported by a small team"},
         {"label": "First response", "value": "Within the published targets for each priority"},
         {"label": "Household", "value": "The member, with up to one household member"},
         {"label": "Journeys", "value": "Multi-leg travel held together in one itinerary"}
       ]'::jsonb,
       max_household_members = 1,
       max_delegates = 1
 where slug = 'membership' and service_depth = '[]'::jsonb;

update public.membership_tiers
   set name = 'Biluxr Private', is_public = false, is_hypothesis = true, is_active = true,
       annual_fee_minor = 25000000, initiation_fee_minor = 5000000, sort_order = 140,
       positioning = 'A dedicated relationship team for households, family offices and multi-residence lives.',
       service_depth = '[
         {"label": "Relationship", "value": "A dedicated team: lead, deputy and specialists"},
         {"label": "First response", "value": "Urgent targets on every request"},
         {"label": "Household", "value": "The whole household, with staff delegates"},
         {"label": "Reporting", "value": "Private office reporting on every arrangement"}
       ]'::jsonb,
       max_household_members = 8, max_delegates = 4, dedicated_lifestyle_manager = true, response_priority = 'urgent'
 where slug = 'private' and not is_hypothesis;

insert into public.membership_tiers (slug, name, description, positioning, annual_fee_minor, initiation_fee_minor, currency,
  invitation_allowance, is_active, is_public, is_hypothesis, sort_order, max_household_members, max_delegates,
  dedicated_lifestyle_manager, response_priority, service_depth) values
  ('select', 'Biluxr Select', 'Pricing hypothesis.', 'An exceptional relationship for one life that moves often.',
    2500000, 500000, 'USD', 2, true, false, true, 110, 1, 0, false, 'standard',
    '[{"label": "Relationship", "value": "A named concierge, supported by the team"},
      {"label": "First response", "value": "Standard targets; priority when time-sensitive"},
      {"label": "Household", "value": "The member and one household member"},
      {"label": "Planning", "value": "Single and multi-leg journeys"}]'::jsonb),
  ('reserve', 'Biluxr Reserve', 'Pricing hypothesis. Working name.', 'Deeper planning, faster answers, more of the household.',
    5000000, 1000000, 'USD', 3, true, false, true, 120, 2, 1, false, 'priority',
    '[{"label": "Relationship", "value": "A dedicated relationship lead"},
      {"label": "First response", "value": "Priority targets on every request"},
      {"label": "Household", "value": "Two household members and one delegate"},
      {"label": "Planning", "value": "Multi-destination journeys and seasonal stays"}]'::jsonb),
  ('black', 'Biluxr Black', 'Pricing hypothesis.', 'A lifestyle manager who knows the whole picture.',
    10000000, 2500000, 'USD', 5, true, false, true, 130, 4, 2, true, 'urgent',
    '[{"label": "Relationship", "value": "A dedicated lifestyle manager"},
      {"label": "First response", "value": "Urgent targets at all times"},
      {"label": "Household", "value": "Four household members and two delegates"},
      {"label": "Planning", "value": "Complex itineraries, aviation and residence coordination"}]'::jsonb)
on conflict (slug) do nothing;

insert into public.privileges (tier_id, title, description, sort_order)
select t.id, p.title, p.description, p.sort_order
from public.membership_tiers t
cross join (values
  ('A single relationship', 'One concierge who knows your life, supported by a team that keeps it moving.', 10),
  ('Considered options', 'Every request returns a short, reasoned set of options — never a search result.', 20),
  ('Remembered preferences', 'Seats, rooms, tables, allergies, the people you travel with. Said once.', 30),
  ('Journeys, held together', 'Flights, stays, tables and transfers gathered into one living itinerary.', 40),
  ('Invitations to extend', 'A small number of invitations to share Biluxr with people you trust.', 50)
) as p(title, description, sort_order)
where t.slug = 'membership'
and not exists (select 1 from public.privileges x where x.tier_id = t.id);

insert into public.request_categories (slug, name, vertical, sort_order) values
  ('travel', 'Travel', 'concierge', 10),
  ('stays', 'Stays', 'concierge', 20),
  ('dining', 'Dining', 'concierge', 30),
  ('aviation', 'Private aviation', 'aviation', 40),
  ('ground', 'Ground transport', 'concierge', 50),
  ('access', 'Events & access', 'concierge', 60),
  ('wellness', 'Wellness', 'concierge', 70),
  ('residences', 'Residences', 'residences', 80),
  ('gifting', 'Gifting', 'concierge', 90),
  ('household', 'Household & errands', 'concierge', 100),
  ('other', 'Something else', 'concierge', 110)
on conflict (slug) do nothing;

insert into public.service_level_targets (priority, first_response_minutes, options_within_hours) values
  ('urgent', 15, 4),
  ('priority', 60, 12),
  ('standard', 240, 48)
on conflict (priority) do nothing;

-- Revenue model scaffolding. All inactive; amounts are placeholders to be set
-- by an administrator before anything is charged.
insert into public.fee_rules (key, label, kind, basis_points, amount_minor, applies_to, is_active) values
  ('service_fee', 'Service fee on arranged bookings', 'percentage', 0, null, 'all', false),
  ('partner_commission', 'Partner commission', 'percentage', 0, null, 'all', false),
  ('premium_sourcing', 'Premium sourcing fee', 'fixed', null, 0, 'concierge', false),
  ('aviation_margin', 'Aviation margin', 'percentage', 0, null, 'aviation', false)
on conflict (key) do nothing;

insert into public.card_programs (slug, name, description, is_active) values
  ('member-card', 'Member card', 'A physical credential identifying a Biluxr member to partners.', false)
on conflict (slug) do nothing;

insert into public.notification_templates (key, channel, subject, body) values
  ('application_received', 'email', 'Your application to Biluxr', 'Thank you, {{first_name}}. Your application has been received. We read every one personally and will be in touch.'),
  ('application_approved', 'email', 'Welcome to Biluxr', '{{first_name}}, we would be glad to have you. Sign in with this address to begin: {{sign_in_url}}'),
  ('request_received', 'email', 'Received: {{request_title}}', 'Your request is with {{concierge_name}}. We will be in touch shortly.'),
  ('options_ready', 'email', 'Options for {{request_title}}', 'A considered set of options is ready for you in Biluxr.')
on conflict (key, channel) do nothing;

insert into public.app_settings (key, value, description) values
  ('founding_cohort_target', '{"members": 25, "providers": 25}', 'Size of the hand-curated founding cohort.'),
  ('launch_market', '"miami"', 'The market being launched in depth first.'),
  ('concierge_presence_enabled', 'false', 'When false, the product never claims a concierge is online.'),
  ('opportunity_weights', '{"member_value": 25, "commercial_accessibility": 20, "brand_alignment": 15, "coverage": 15, "revenue_potential": 10, "integration_feasibility": 10, "operational_reliability": 5}',
    'Weights for ranking partnership opportunities. They sum to 100.'),
  ('outreach_authorized', 'false', 'Founder authorization for staff to record approved outreach as sent. Biluxr never sends outreach itself.'),
  ('outreach_follow_up_days', '5', 'Minimum days between a sent message and a follow-up.')
on conflict (key) do nothing;

-- Vetting rules: what a provider in each category must evidence (verified and
-- unexpired) before it can be approved. Biluxr does not operate aircraft or
-- vehicles; it verifies the certificates of the operators it works with.
insert into public.category_requirements (category_slug, document_kind, note) values
  ('aviation', 'operating_certificate', 'The charter operator''s air operator certificate.'),
  ('aviation', 'insurance', 'Aviation liability cover naming the operator.'),
  ('aviation', 'safety_audit', 'A current independent safety audit of the operator.'),
  ('ground', 'license', 'Commercial passenger transport licence for the market.'),
  ('ground', 'insurance', 'Commercial auto liability cover.'),
  ('wellness', 'license', 'Practitioner or facility licence where the market requires one.'),
  ('wellness', 'insurance', 'Professional liability cover.'),
  ('residences', 'agreement', 'Signed management or owner agreement.'),
  ('residences', 'insurance', 'Property and liability cover.'),
  ('household', 'insurance', 'General liability cover for in-home services.'),
  ('stays', 'agreement', 'Signed partnership terms.')
on conflict do nothing;
