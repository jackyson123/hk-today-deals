# 香港今日著數 · HK Today Deals

每日香港超市格價 + 智能購物籃。資料來自消費者委員會「格價資訊通」及 Jetso Club，由 GitHub Actions 每日 3 次自動更新。

- 網站：<https://hk-today-deals.vercel.app>
- 資料來源：[格價資訊通](https://online-price-watch.consumer.org.hk/opw/opendata/pricewatch.json) · [Jetso Club](https://www.jetsoclub.com/)

## 功能

- **9 間超市即日格價**：百佳、惠康、Market Place、AEON、屈臣氏、萬寧、大昌食品、龍豐、莎莎；每件貨顯示最低價、價差百分比同多件優惠。
- **智能購物籃**：逐件貨揀最抵超市，計出「分開買」總額、最平「單一超市」總額、實際慳幾多（HK$ 同 %），並自動套用「買 2 件 $12」「買 2 件慳 $4」「買 1 送 1」等優惠；購物籃存於 `localStorage`。
- **今日差價榜**：同一件貨唔同超市嘅差價排名（按百分比／金額）。
- **跌價追蹤**：對比昨日最低價；今日未變就列出近 7 日由高位回落、而家係 7 日低位嘅貨品，附 7 日走勢圖。
- **優惠情報**：Jetso Club 最新著數卡片。
- 中文／英文搜尋（例如 `牛奶`、`milk`、`vita`）、分類／超市篩選、排序。
- 響應式：1280px 以上用多超市比較表，以下用貨品卡（手機單欄、平板兩欄）。

## 開發

```bash
npm install
npm run dev        # 先產生精簡資料，再開 next dev
npm run build      # prebuild 會自動產生 public/data/derived/*
npm run start
```

| 指令 | 用途 |
| --- | --- |
| `npm run build:derived` | 由原始資料產生前端用精簡 JSON |
| `npm run typecheck` | TypeScript 檢查 |
| `npm test` | Vitest 單元測試（購物籃最佳化、優惠解析、差價／跌價、搜尋） |
| `npm run test:e2e` | Playwright 瀏覽器測試（1440×900、980×1400、390×844） |
| `npm run update-data` | 手動抓最新格價同 Jetso 資料 |

## 資料流程

```
scripts/update-data.js        → public/data/latest.json + history.json   （GitHub Actions：08:00 / 12:00 / 18:00 HKT）
scripts/build-derived.js      → public/data/derived/{products,history,jetso}.json   （build 前自動執行）
```

- 原始 JSON schema 保持不變，`update-data.js` 同每日 workflow 照舊運作。
- 前端只讀 `derived/` 嘅精簡檔（貨品約 270 KB、走勢約 360 KB），避免手機下載 7 MB 原始資料。
- `derived/` 唔會 commit，每次 build 重新產生，所以資料更新後 Vercel 會自動用新數據。

## 部署

推上 `main` 即由 Vercel 自動部署。`npm run build` 會先跑 `build:derived`，再靜態輸出頁面；資料於瀏覽器載入後即時計算。

## 免責

價格為各超市單件價，優惠、貨品供應及實際收費以店舖為準。本網站非官方網站，只供參考。
