CREATE EXTENSION IF NOT EXISTS "pgcrypto";

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
    CREATE TYPE user_role AS ENUM ('author', 'reader');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'article_status') THEN
    CREATE TYPE article_status AS ENUM ('Draft', 'Published');
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(120) NOT NULL CHECK (name ~ '^[A-Za-z ]+$'),
  email VARCHAR(254) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role user_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS articles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(150) NOT NULL CHECK (char_length(title) BETWEEN 1 AND 150),
  content TEXT NOT NULL CHECK (char_length(content) >= 50),
  category VARCHAR(80) NOT NULL,
  status article_status NOT NULL DEFAULT 'Draft',
  author_id UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ NULL
);

CREATE INDEX IF NOT EXISTS idx_articles_public
  ON articles (status, category, created_at DESC)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_articles_author
  ON articles (author_id, created_at DESC);

CREATE TABLE IF NOT EXISTS read_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  article_id UUID NOT NULL REFERENCES articles(id),
  reader_id UUID NULL REFERENCES users(id),
  ip_hash VARCHAR(64) NULL,
  user_agent TEXT NULL,
  read_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_read_logs_article_date
  ON read_logs (article_id, read_at);

CREATE INDEX IF NOT EXISTS idx_read_logs_recent_reader
  ON read_logs (article_id, reader_id, read_at DESC);

CREATE INDEX IF NOT EXISTS idx_read_logs_recent_guest
  ON read_logs (article_id, ip_hash, read_at DESC);

CREATE TABLE IF NOT EXISTS daily_analytics (
  article_id UUID NOT NULL REFERENCES articles(id),
  date DATE NOT NULL,
  view_count INTEGER NOT NULL DEFAULT 0 CHECK (view_count >= 0),
  PRIMARY KEY (article_id, date)
);
