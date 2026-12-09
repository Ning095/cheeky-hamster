const { neon } = require("@neondatabase/serverless");

const ALLOWED_PATTERNS = new Set(["dorsal", "solid", "cow", "tabby", "belly", "dots", "star"]);
const ALLOWED_EYES = new Set(["cheeky", "sideeye", "sparkle", "sleepy"]);
const ALLOWED_ACC = new Set(["none", "crown", "sunglasses", "bow", "orange"]);

function cleanStr(val, maxLen, fallback = "") {
  if (typeof val !== "string") return fallback;
  return val.trim().slice(0, maxLen) || fallback;
}

function cleanColor(val) {
  if (val === "rainbow") return "rainbow";
  if (typeof val === "string" && /^#[0-9a-fA-F]{3,8}$/.test(val.trim())) {
    return val.trim();
  }
  return "#FF9F43";
}

function cleanInt(val, min = 0, max = 999999) {
  const n = Number(val);
  if (!Number.isFinite(n)) return 0;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function mapRow(row) {
  return {
    id: Number(row.id),
    ownerName: row.owner_name,
    hamsterName: row.hamster_name,
    motto: row.motto || "",
    colorHex: row.color_hex,
    colorName: row.color_name || "",
    pattern: row.pattern,
    eye: row.eye,
    accessory: row.accessory,
    score: Number(row.score || 0),
    defused: Number(row.defused || 0),
    grade: row.grade || "-",
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function parseBody(req) {
  if (!req.body) return {};
  if (typeof req.body === "string") {
    try {
      return JSON.parse(req.body);
    } catch (_) {
      return {};
    }
  }
  return req.body;
}

async function ensureNeonTable(sql) {
  await sql`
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
    )
  `;
}

async function handleNeon(req, res, dbUrl) {
  const sql = neon(dbUrl);
  await ensureNeonTable(sql);

  if (req.method === "GET") {
    const sort = req.query.sort === "score" ? "score" : "recent";
    const rows =
      sort === "score"
        ? await sql`SELECT * FROM cheeky_hamsters ORDER BY score DESC, updated_at DESC LIMIT 80`
        : await sql`SELECT * FROM cheeky_hamsters ORDER BY updated_at DESC, id DESC LIMIT 80`;
    return res.status(200).json({ provider: "Neon Postgres", items: rows.map(mapRow) });
  }

  if (req.method === "POST") {
    const body = parseBody(req);
    const hamsterName = cleanStr(body.hamsterName, 30);
    if (!hamsterName) {
      return res.status(400).json({ error: "MISSING_NAME", message: "請輸入倉鼠名稱" });
    }
    const ownerName = cleanStr(body.ownerName, 30, "匿名飼主");
    const motto = cleanStr(body.motto, 120, "");
    const colorHex = cleanColor(body.colorHex);
    const colorName = cleanStr(body.colorName, 30, "");
    const pattern = ALLOWED_PATTERNS.has(body.pattern) ? body.pattern : "dorsal";
    const eye = ALLOWED_EYES.has(body.eye) ? body.eye : "cheeky";
    const accessory = ALLOWED_ACC.has(body.accessory) ? body.accessory : "none";
    const score = cleanInt(body.score);
    const defused = cleanInt(body.defused);
    const grade = cleanStr(body.grade, 4, "-");

    const inserted = await sql`
      INSERT INTO cheeky_hamsters (
        owner_name, hamster_name, motto, color_hex, color_name,
        pattern, eye, accessory, score, defused, grade
      ) VALUES (
        ${ownerName}, ${hamsterName}, ${motto}, ${colorHex}, ${colorName},
        ${pattern}, ${eye}, ${accessory}, ${score}, ${defused}, ${grade}
      )
      RETURNING *
    `;
    return res.status(201).json({ provider: "Neon Postgres", item: mapRow(inserted[0]) });
  }

  if (req.method === "PATCH") {
    const body = parseBody(req);
    const id = Number(req.query.id || body.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: "INVALID_ID", message: "缺少有效的資料 ID" });
    }

    const existing = await sql`SELECT * FROM cheeky_hamsters WHERE id = ${id}`;
    if (!existing.length) {
      return res.status(404).json({ error: "NOT_FOUND", message: "找不到該筆雲端資料" });
    }

    const cur = existing[0];
    const ownerName = body.ownerName !== undefined ? cleanStr(body.ownerName, 30, "匿名飼主") : cur.owner_name;
    const hamsterName = body.hamsterName !== undefined ? cleanStr(body.hamsterName, 30, cur.hamster_name) : cur.hamster_name;
    const motto = body.motto !== undefined ? cleanStr(body.motto, 120, "") : cur.motto;
    const colorHex = body.colorHex !== undefined ? cleanColor(body.colorHex) : cur.color_hex;
    const colorName = body.colorName !== undefined ? cleanStr(body.colorName, 30, "") : cur.color_name;
    const pattern = body.pattern && ALLOWED_PATTERNS.has(body.pattern) ? body.pattern : cur.pattern;
    const eye = body.eye && ALLOWED_EYES.has(body.eye) ? body.eye : cur.eye;
    const accessory = body.accessory && ALLOWED_ACC.has(body.accessory) ? body.accessory : cur.accessory;
    const score = body.score !== undefined ? Math.max(cur.score, cleanInt(body.score)) : cur.score;
    const defused = body.defused !== undefined ? Math.max(cur.defused, cleanInt(body.defused)) : cur.defused;
    const grade = body.grade !== undefined ? cleanStr(body.grade, 4, cur.grade) : cur.grade;

    const updated = await sql`
      UPDATE cheeky_hamsters SET
        owner_name = ${ownerName},
        hamster_name = ${hamsterName},
        motto = ${motto},
        color_hex = ${colorHex},
        color_name = ${colorName},
        pattern = ${pattern},
        eye = ${eye},
        accessory = ${accessory},
        score = ${score},
        defused = ${defused},
        grade = ${grade},
        updated_at = NOW()
      WHERE id = ${id}
      RETURNING *
    `;
    return res.status(200).json({ provider: "Neon Postgres", item: mapRow(updated[0]) });
  }

  if (req.method === "DELETE") {
    const body = parseBody(req);
    const id = Number(req.query.id || body.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: "INVALID_ID", message: "缺少有效的資料 ID" });
    }
    const deleted = await sql`DELETE FROM cheeky_hamsters WHERE id = ${id} RETURNING id`;
    if (!deleted.length) {
      return res.status(404).json({ error: "NOT_FOUND", message: "資料已不存在或已被刪除" });
    }
    return res.status(200).json({ provider: "Neon Postgres", deletedId: id });
  }

  return res.status(405).json({ error: "METHOD_NOT_ALLOWED" });
}

async function handleSupabase(req, res, supabaseUrl, supabaseKey) {
  const base = supabaseUrl.replace(/\/+$/, "") + "/rest/v1/cheeky_hamsters";
  const headers = {
    apikey: supabaseKey,
    Authorization: `Bearer ${supabaseKey}`,
    "Content-Type": "application/json",
    Prefer: "return=representation"
  };

  if (req.method === "GET") {
    const order = req.query.sort === "score" ? "score.desc,updated_at.desc" : "updated_at.desc,id.desc";
    const resp = await fetch(`${base}?select=*&order=${encodeURIComponent(order)}&limit=80`, { headers });
    if (!resp.ok) throw new Error(`Supabase GET ${resp.status}: ${await resp.text()}`);
    const rows = await resp.json();
    return res.status(200).json({ provider: "Supabase", items: rows.map(mapRow) });
  }

  if (req.method === "POST") {
    const body = parseBody(req);
    const hamsterName = cleanStr(body.hamsterName, 30);
    if (!hamsterName) {
      return res.status(400).json({ error: "MISSING_NAME", message: "請輸入倉鼠名稱" });
    }
    const payload = {
      owner_name: cleanStr(body.ownerName, 30, "匿名飼主"),
      hamster_name: hamsterName,
      motto: cleanStr(body.motto, 120, ""),
      color_hex: cleanColor(body.colorHex),
      color_name: cleanStr(body.colorName, 30, ""),
      pattern: ALLOWED_PATTERNS.has(body.pattern) ? body.pattern : "dorsal",
      eye: ALLOWED_EYES.has(body.eye) ? body.eye : "cheeky",
      accessory: ALLOWED_ACC.has(body.accessory) ? body.accessory : "none",
      score: cleanInt(body.score),
      defused: cleanInt(body.defused),
      grade: cleanStr(body.grade, 4, "-")
    };
    const resp = await fetch(base, { method: "POST", headers, body: JSON.stringify(payload) });
    if (!resp.ok) throw new Error(`Supabase POST ${resp.status}: ${await resp.text()}`);
    const rows = await resp.json();
    return res.status(201).json({ provider: "Supabase", item: mapRow(rows[0]) });
  }

  if (req.method === "PATCH") {
    const body = parseBody(req);
    const id = Number(req.query.id || body.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: "INVALID_ID", message: "缺少有效的資料 ID" });
    }
    const patch = { updated_at: new Date().toISOString() };
    if (body.ownerName !== undefined) patch.owner_name = cleanStr(body.ownerName, 30, "匿名飼主");
    if (body.hamsterName !== undefined) patch.hamster_name = cleanStr(body.hamsterName, 30);
    if (body.motto !== undefined) patch.motto = cleanStr(body.motto, 120, "");
    if (body.colorHex !== undefined) patch.color_hex = cleanColor(body.colorHex);
    if (body.colorName !== undefined) patch.color_name = cleanStr(body.colorName, 30, "");
    if (body.pattern && ALLOWED_PATTERNS.has(body.pattern)) patch.pattern = body.pattern;
    if (body.eye && ALLOWED_EYES.has(body.eye)) patch.eye = body.eye;
    if (body.accessory && ALLOWED_ACC.has(body.accessory)) patch.accessory = body.accessory;
    if (body.score !== undefined) patch.score = cleanInt(body.score);
    if (body.defused !== undefined) patch.defused = cleanInt(body.defused);
    if (body.grade !== undefined) patch.grade = cleanStr(body.grade, 4, "-");

    const resp = await fetch(`${base}?id=eq.${id}`, { method: "PATCH", headers, body: JSON.stringify(patch) });
    if (!resp.ok) throw new Error(`Supabase PATCH ${resp.status}: ${await resp.text()}`);
    const rows = await resp.json();
    if (!rows.length) return res.status(404).json({ error: "NOT_FOUND", message: "找不到該筆雲端資料" });
    return res.status(200).json({ provider: "Supabase", item: mapRow(rows[0]) });
  }

  if (req.method === "DELETE") {
    const body = parseBody(req);
    const id = Number(req.query.id || body.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: "INVALID_ID", message: "缺少有效的資料 ID" });
    }
    const resp = await fetch(`${base}?id=eq.${id}`, { method: "DELETE", headers });
    if (!resp.ok) throw new Error(`Supabase DELETE ${resp.status}: ${await resp.text()}`);
    const rows = await resp.json();
    if (!rows.length) return res.status(404).json({ error: "NOT_FOUND", message: "資料已不存在或已被刪除" });
    return res.status(200).json({ provider: "Supabase", deletedId: id });
  }

  return res.status(405).json({ error: "METHOD_NOT_ALLOWED" });
}

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  try {
    const dbUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL;
    if (dbUrl) {
      return await handleNeon(req, res, dbUrl);
    }

    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
    if (supabaseUrl && supabaseKey) {
      return await handleSupabase(req, res, supabaseUrl, supabaseKey);
    }

    return res.status(503).json({
      error: "CLOUD_DB_NOT_CONFIGURED",
      message: "尚未設定雲端資料庫（請在 Vercel 連接 Neon Postgres 或 Supabase 環境變數後重新部署）。"
    });
  } catch (err) {
    console.error("Cloud gallery API error:", err);
    return res.status(500).json({
      error: "DATABASE_ERROR",
      message: err && err.message ? err.message : "雲端資料庫讀寫失敗"
    });
  }
};
