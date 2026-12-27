alter table chunks add column if not exists semantic_embedding vector(384);
alter table chunks add column if not exists semantic_model text;
alter table runs add column if not exists summary jsonb not null default '{}'::jsonb;
