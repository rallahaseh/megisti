-- The backend reads and writes profiles with the service_role key.
-- Restore the table privileges it needs (the role lost them on the remote project).
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO service_role;
