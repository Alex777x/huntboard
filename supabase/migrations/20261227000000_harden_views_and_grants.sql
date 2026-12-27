-- ============================================================================
-- HuntBoard — Lock down views, SECURITY DEFINER RPC grants, and UPDATE policies
-- Fixes default PUBLIC / anon privileges on public.recruiter_visible_profiles,
-- restricts authenticated-only RPCs from PUBLIC and anon execution, and adds
-- explicit TO authenticated + WITH CHECK guards on UPDATE RLS policies.
-- ============================================================================

-- 1. Lock down recruiter_visible_profiles view
-- NOTE: Do NOT set security_invoker = true here because public.profiles
-- intentionally has no cross-user SELECT RLS policy; security_invoker = true
-- would break recruiter talent search. Instead, explicitly revoke all default
-- privileges (preventing anon read/update/delete and authenticated writes),
-- grant SELECT only to authenticated, and enable security_barrier.
REVOKE ALL ON public.recruiter_visible_profiles FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.recruiter_visible_profiles TO authenticated;
ALTER VIEW public.recruiter_visible_profiles SET (security_barrier = true);

-- 2. Restrict authenticated-only SECURITY DEFINER RPCs from PUBLIC and anon
DO $$
BEGIN
    IF to_regprocedure('public.get_seeker_invites()') IS NOT NULL THEN
        REVOKE ALL ON FUNCTION public.get_seeker_invites() FROM PUBLIC, anon;
        GRANT EXECUTE ON FUNCTION public.get_seeker_invites() TO authenticated;
    END IF;

    IF to_regprocedure('public.get_job_applicants_with_profiles(uuid)') IS NOT NULL THEN
        REVOKE ALL ON FUNCTION public.get_job_applicants_with_profiles(UUID) FROM PUBLIC, anon;
        GRANT EXECUTE ON FUNCTION public.get_job_applicants_with_profiles(UUID) TO authenticated;
    END IF;

    IF to_regprocedure('public.get_invite_notification_context(uuid,uuid)') IS NOT NULL THEN
        REVOKE ALL ON FUNCTION public.get_invite_notification_context(UUID, UUID) FROM PUBLIC, anon;
        GRANT EXECUTE ON FUNCTION public.get_invite_notification_context(UUID, UUID) TO authenticated;
    END IF;

    IF to_regprocedure('public.increment_token_balance(uuid,integer)') IS NOT NULL THEN
        REVOKE ALL ON FUNCTION public.increment_token_balance(UUID, INTEGER) FROM PUBLIC, anon;
        GRANT EXECUTE ON FUNCTION public.increment_token_balance(UUID, INTEGER) TO authenticated;
    END IF;

    IF to_regprocedure('public.is_admin()') IS NOT NULL THEN
        REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC, anon;
        GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;
    END IF;

    IF to_regprocedure('public.request_recruiter_verification(text,text)') IS NOT NULL THEN
        REVOKE ALL ON FUNCTION public.request_recruiter_verification(TEXT, TEXT) FROM PUBLIC, anon;
        GRANT EXECUTE ON FUNCTION public.request_recruiter_verification(TEXT, TEXT) TO authenticated;
    END IF;

    IF to_regprocedure('public.confirm_recruiter_verification(text)') IS NOT NULL THEN
        REVOKE ALL ON FUNCTION public.confirm_recruiter_verification(TEXT) FROM PUBLIC, anon;
        GRANT EXECUTE ON FUNCTION public.confirm_recruiter_verification(TEXT) TO authenticated;
    END IF;
END;
$$;

-- 3. Enforce explicit TO authenticated + WITH CHECK ownership on UPDATE policies
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile" ON public.profiles
    FOR UPDATE TO authenticated
    USING ((SELECT auth.uid()) = id)
    WITH CHECK ((SELECT auth.uid()) = id);

DROP POLICY IF EXISTS "Receivers can update status of received invites" ON public.invites;
CREATE POLICY "Receivers can update status of received invites" ON public.invites
    FOR UPDATE TO authenticated
    USING ((SELECT auth.uid()) = receiver_id)
    WITH CHECK ((SELECT auth.uid()) = receiver_id);

DROP POLICY IF EXISTS "Authors can update own posts" ON public.community_posts;
CREATE POLICY "Authors can update own posts" ON public.community_posts
    FOR UPDATE TO authenticated
    USING ((SELECT auth.uid()) = author_id)
    WITH CHECK ((SELECT auth.uid()) = author_id);

-- ============================================================================
-- Local verification query (run against local PostgreSQL / psql):
--
-- SELECT
--   has_table_privilege('anon', 'public.recruiter_visible_profiles', 'SELECT') AS anon_can_select,
--   has_table_privilege('anon', 'public.recruiter_visible_profiles', 'UPDATE') AS anon_can_update,
--   has_table_privilege('anon', 'public.recruiter_visible_profiles', 'DELETE') AS anon_can_delete,
--   has_table_privilege('authenticated', 'public.recruiter_visible_profiles', 'SELECT') AS auth_can_select,
--   has_table_privilege('authenticated', 'public.recruiter_visible_profiles', 'UPDATE') AS auth_can_update,
--   has_table_privilege('authenticated', 'public.recruiter_visible_profiles', 'DELETE') AS auth_can_delete;
--
-- Expected:
--   anon_can_select = false, anon_can_update = false, anon_can_delete = false
--   auth_can_select = true,  auth_can_update = false, auth_can_delete = false
-- ============================================================================
