-- DEVNATIC reads and writes through its authenticated server, including when
-- hosted on Supabase. Public API roles must not access account or chat data.
DO $$
DECLARE
  app_table TEXT;
  api_role TEXT;
BEGIN
  FOREACH app_table IN ARRAY ARRAY[
    'User', 'Account', 'Session', 'Verification', 'Profile', 'Skill',
    'UserSkill', 'Interest', 'UserInterest', 'UserRole', 'Project',
    'ProjectMember', 'ProjectApplication', 'Connection', 'SavedProfile',
    'Conversation', 'ConversationMember', 'Message', 'Post', 'Comment',
    'Reaction', 'Bookmark', 'Community', 'CommunityMember', 'Notification',
    'Endorsement', 'Achievement', 'UserBlock', 'Report', 'Task',
    'Milestone', 'Event', '_prisma_migrations'
  ] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', app_table);
    EXECUTE format('REVOKE ALL PRIVILEGES ON TABLE public.%I FROM PUBLIC', app_table);
    FOR api_role IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon', 'authenticated') LOOP
      EXECUTE format('REVOKE ALL PRIVILEGES ON TABLE public.%I FROM %I', app_table, api_role);
    END LOOP;
  END LOOP;
END $$;
