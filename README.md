# Nathaniel 胡皓承 Portfolio

手繪互動房間與個人作品集。

- `index.html`、`room.css`、`room.js` 組成互動首頁。
- `list.html` 與 `en/index.html` 分別是中、英文作品索引。
- `video.html`、`motion.html`、`art.html`、`dev.html` 是分類頁，英文版在 `en/`。
- 房間圖層和座標在 `img/room2/`。影片與封面分別在 `media/` 和 `posters/`。

## 本機預覽

在專案目錄執行 `python3 -m http.server 8765`，再開啟 `http://localhost:8765/`。

## GitHub Pages

`nathu42/nathu42.github.io` 的 `main` 分支根目錄是 GitHub Pages 的發布來源。推送網站檔案後，Pages 會自動部署到 [nathu42.github.io](https://nathu42.github.io/)。

GitHub Pages 上的留言板使用既有的 Netlify 留言 API。Netlify 部署則使用同站的 `/api/guestbook`。留言 API 的原始碼位於 `netlify/functions/guestbook.mjs`。
