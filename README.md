# 雞歪倉鼠 Cheeky Hamster

自然科學與人工智慧期末專題網站：結合倉鼠真實自然習性、8 種不定時炸彈養成小遊戲、彩虹全色系外觀工坊，以及支援多國語系（繁中／英／韓／日）與 RWD 的雲端玩家造型牆／排行榜。

## 主要功能

1. **外觀工坊**：支援經典自然色、全彩虹七色、夢幻彩虹漸層與自訂色票；7 種毛皮紋路、4 種眼神氣質、5 種配件。
2. **養鼠實戰小遊戲**：90 秒飼主考驗 & 佛系無限模式，包含 8 種倉鼠習性不定時炸彈（打翻水碗、拒喝水、挑食、塞滿嘴、抱起突襲尿尿、尿在窩裡、半夜跑滾輪超吵、狂咬鐵籠）。
3. **習性圖鑑**：解鎖事件即可閱讀背後的自然科學原理解析。
4. **雲端玩家造型牆 & 排行榜（CRUD）**：透過 `/api/hamsters` 讀寫共用雲端資料庫（支援 Neon Postgres 與 Supabase），可新增投稿、排序/搜尋查看、編輯內容、一鍵套用他人造型與刪除資料。
5. **RWD 響應式設計 & 四國語系**：支援繁體中文、English、한국어、日本語即時切換。

## 部署到 Vercel 並連接雲端資料庫

1. 將本專案上傳至公開 GitHub 專案庫。
2. 在 [Vercel](https://vercel.com) 匯入該 GitHub 專案庫並部署。
3. 到 Vercel 專案頁的 **Storage / Marketplace** 連接 **Neon Postgres**（推薦：首次 API 請求會自動建表 `cheeky_hamsters`）或 **Supabase**（若使用 Supabase，請至 SQL Editor 執行 `schema.sql`，並於 Vercel Environment Variables 設定 `SUPABASE_URL` 與 `SUPABASE_SERVICE_ROLE_KEY`）。
4. 設定完成後於 Vercel 執行 **Redeploy**，即可在正式網址使用跨瀏覽器同步的「雲端造型牆 & 排行榜」。
