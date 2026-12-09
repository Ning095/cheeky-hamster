-- 雞歪倉鼠雲端玩家造型牆／排行榜資料表
-- 若在 Vercel 連接 Neon Postgres，API 會在第一次請求時自動建立此表；
-- 若連接 Supabase，請在 Supabase SQL Editor 執行以下 SQL：

CREATE TABLE IF NOT EXISTS cheeky_hamsters (
  id BIGSERIAL PRIMARY KEY,
  owner_name VARCHAR(40) NOT NULL DEFAULT '匿名飼主',
  hamster_name VARCHAR(40) NOT NULL,
  motto VARCHAR(140) NOT NULL DEFAULT '',
  color_hex VARCHAR(32) NOT NULL DEFAULT '#FF9F43',
  color_name VARCHAR(40) NOT NULL DEFAULT '蜜橘橙',
  pattern VARCHAR(24) NOT NULL DEFAULT 'dorsal',
  eye VARCHAR(24) NOT NULL DEFAULT 'cheeky',
  accessory VARCHAR(24) NOT NULL DEFAULT 'none',
  score INTEGER NOT NULL DEFAULT 0,
  defused INTEGER NOT NULL DEFAULT 0,
  grade VARCHAR(8) NOT NULL DEFAULT '-',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
