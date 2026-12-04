-- Remove the redundant index on (user_id, created_at DESC).
-- mahi_ai_messages_user_created_idx already provides the same index.
DROP INDEX IF EXISTS public.mahi_ai_messages_user_created_memory_idx;
