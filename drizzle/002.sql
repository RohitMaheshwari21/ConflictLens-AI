create extension if not exists vector;
alter table chunks add column if not exists embedding vector(384);
alter table chunks add column if not exists model text;
