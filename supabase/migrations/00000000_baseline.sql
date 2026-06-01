-- ═══════════════════════════════════════════════════════════════════
-- Baseline Migration
-- ═══════════════════════════════════════════════════════════════════
-- This is the SSOT baseline. Never edit this file directly after running it.
-- Add all new changes as new timestamped migration files.

-- ── Extensions ────────────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_cron";  -- for scheduled jobs

-- ── Updated-at trigger (apply to every table) ─────────────────────
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$;

-- ── RLS helper functions ───────────────────────────────────────────
-- These are the building blocks for all your RLS policies.
-- Customize `is_member` and `is_admin` for your auth model.

/**
 * is_member(org_id) — true if the current user belongs to the given org.
 *
 * Replace this with your membership check. For a multi-tenant SaaS:
 *   SELECT EXISTS (
 *     SELECT 1 FROM memberships
 *     WHERE org_id = $1 AND user_id = auth.uid() AND status = 'active'
 *   );
 */
CREATE OR REPLACE FUNCTION public.is_member(p_org_id UUID)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM memberships
        WHERE org_id = p_org_id
          AND user_id = auth.uid()
          AND status = 'active'
    );
END;
$$;

/**
 * is_admin(org_id) — true if the current user is an admin of the given org.
 */
CREATE OR REPLACE FUNCTION public.is_admin(p_org_id UUID)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM memberships
        WHERE org_id = p_org_id
          AND user_id = auth.uid()
          AND role IN ('admin', 'owner')
          AND status = 'active'
    );
END;
$$;

-- ── Organizations table ────────────────────────────────────────────
CREATE TABLE public.organizations (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    name        TEXT NOT NULL CHECK (char_length(name) <= 100),
    slug        TEXT UNIQUE,
    plan_tier   TEXT NOT NULL DEFAULT 'free' CHECK (plan_tier IN ('free', 'essentials', 'pro')),
    owner_id    UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE
);

ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER trg_organizations_updated_at
    BEFORE UPDATE ON public.organizations
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- RLS: members can read their org
CREATE POLICY "members can read org"
    ON public.organizations FOR SELECT
    USING (is_member(id));

-- RLS: admins can update org
CREATE POLICY "admins can update org"
    ON public.organizations FOR UPDATE
    USING (is_admin(id));

-- ── Profiles table ─────────────────────────────────────────────────
-- Linked 1:1 to auth.users. Auto-created on signup via trigger.
CREATE TABLE public.profiles (
    id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    full_name   TEXT CHECK (char_length(full_name) <= 100),
    avatar_url  TEXT,
    email       TEXT CHECK (char_length(email) <= 254)
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER trg_profiles_updated_at
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- RLS: users can read/update only their own profile
CREATE POLICY "users can read own profile"
    ON public.profiles FOR SELECT USING (auth.uid() = id);

CREATE POLICY "users can update own profile"
    ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- Auto-create a profile row when a new user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1))
    );
    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ── Memberships table ──────────────────────────────────────────────
CREATE TABLE public.memberships (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    org_id      UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    role        TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'member')),
    status      TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'invited', 'suspended')),
    UNIQUE (org_id, user_id)
);

ALTER TABLE public.memberships ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER trg_memberships_updated_at
    BEFORE UPDATE ON public.memberships
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- RLS: members can see other members in the same org
CREATE POLICY "members can read org memberships"
    ON public.memberships FOR SELECT
    USING (is_member(org_id));

-- RLS: admins can manage memberships
CREATE POLICY "admins can manage memberships"
    ON public.memberships FOR ALL
    USING (is_admin(org_id));

-- ── Audit Log table ────────────────────────────────────────────────
-- Every write in the app should log here. Never delete rows.
CREATE TABLE public.audit_log (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    org_id      UUID REFERENCES public.organizations(id) ON DELETE SET NULL,
    actor_id    UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    action      TEXT NOT NULL,              -- e.g. "item.created", "member.removed"
    table_name  TEXT,
    record_id   UUID,
    old_data    JSONB,
    new_data    JSONB,
    ip_address  TEXT
);

ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;

-- RLS: admins can read their org's audit log
CREATE POLICY "admins can read audit log"
    ON public.audit_log FOR SELECT
    USING (is_admin(org_id));

-- Only service role can insert (via RPCs/edge functions — never direct client writes)
CREATE POLICY "service role can insert audit log"
    ON public.audit_log FOR INSERT
    WITH CHECK (true);

-- ── Example domain table (replace with your entities) ─────────────
CREATE TABLE public.items (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    org_id      UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    created_by  UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    title       TEXT NOT NULL CHECK (char_length(title) <= 100),
    description TEXT CHECK (char_length(description) <= 2000),
    status      TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive'))
);

ALTER TABLE public.items ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER trg_items_updated_at
    BEFORE UPDATE ON public.items
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Indexes
CREATE INDEX idx_items_org_id ON public.items(org_id);
CREATE INDEX idx_items_org_status ON public.items(org_id, status);

-- RLS: members can read active items
CREATE POLICY "members can read items"
    ON public.items FOR SELECT
    USING (is_member(org_id) AND status = 'active');

-- RLS: members can create items
CREATE POLICY "members can create items"
    ON public.items FOR INSERT
    WITH CHECK (is_member(org_id) AND auth.uid() = created_by);

-- RLS: creators and admins can update items
CREATE POLICY "creators and admins can update items"
    ON public.items FOR UPDATE
    USING (is_member(org_id) AND (auth.uid() = created_by OR is_admin(org_id)));

-- No hard deletes — use status = 'inactive' instead
