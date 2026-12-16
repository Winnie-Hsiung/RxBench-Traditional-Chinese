# RxBench 藥典辨識台 (Traditional Chinese Pill Identification Trainer)

[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.25276215.svg)](https://doi.org/10.5281/zenodo.25276215)

**Created by Shih-Yi Winnie Hsiung**

繁體中文版臨床口服藥品外觀與藥理雙階段辨識訓練台，結合**台灣醫學中心／健保常用口服藥品**（含刻字、劑型、刻痕、健保代碼與國考重點）與**美國國家醫學圖書館 NIH C3PI 實拍微距影像**，專為台灣藥學生、藥師國考考生與臨床調劑人員打造。

本專案為純前端靜態網頁應用（React + TypeScript + Vite），**不需要任何後端伺服器或 API 金鑰**，可直接部署於 GitHub Pages 線上開啟，或下載至個人電腦離線執行。

---

## 主要功能 Features

- **雙題庫來源（共 111 品項）**：收錄 55 種台灣健保／醫學中心常見口服藥品與 56 種美國 NIH C3PI 實拍微距藥品，支援依題庫來源與藥理器官系統篩選。
- **雙階段辨識測驗**：
  - 第一階段：透過藥品外觀、顏色、形狀、刻痕與刻字判讀藥名（支援「四選一」與中英文「自由輸入」模式）。
  - 第二階段：確認藥品正確的臨床適應症與藥理分類，並於複習階段顯示完整健保代碼與臨床調劑重點。
- **高解析檢視與並排影像對比**：測驗時可直接點擊藥品圖片放大查看高解析細節（支援 `1×`、`2.15×`、`3.1×` 放大倍率與正／背面切換），並可開啟「影像對比」與外觀相似藥品並排比較及同步平移檢視。
- **完整藥品圖鑑（Formulary）**：支援依全部欄位、藥品名稱、健保代碼或臨床適應症關鍵字即時過濾搜尋與反白顯示。
- **學習分析與自適應錯題強化**：自動於瀏覽器本機（`localStorage`）儲存答題紀錄、精熟度與各藥理分類正確率，並依間隔重複權重自動加強易錯藥品。

---

<img width="1542" height="1058" alt="UI_User_interface" src="https://github.com/user-attachments/assets/c32be5c3-76f0-4a46-8579-66384998c6dc" />
User interface

---

<img width="1538" height="1056" alt="UI_Test_screen" src="https://github.com/user-attachments/assets/ac796a26-8499-452c-bc7a-541a7efff4c1" />
Test screen

---

<img width="1539" height="1053" alt="UI_Medicine_list" src="https://github.com/user-attachments/assets/6c5448f8-598e-412b-b5bd-5338e809e43e" />
Medicine list

---

<img width="1542" height="1055" alt="UI_Learning_analysis" src="https://github.com/user-attachments/assets/73b31043-50fe-443e-af81-2a60763737d4" />

Learning analysis

---
## 方法一：直接使用瀏覽器開啟 

- https://rxbench-tw.ai.studio
- https://Winnie-Hsiung.github.io/RxBench-Traditional-Chinese/

---

## 方法二：在個人電腦下載並執行 (Run Locally)

### 環境需求
- [Node.js](https://nodejs.org/) 18 以上（建議 Node.js 20 LTS）

### 步驟

```bash
# 1. 下載專案（或直接於 GitHub 點選 Code -> Download ZIP 並解壓縮）
git clone https://github.com/Winnie-Hsiung/RxBench-Traditional-Chinese.git
cd RxBench-Traditional-Chinese

# 2. 安裝相依套件
npm install

# 3. 啟動本機開發伺服器
npm run dev
```

啟動後於瀏覽器開啟 `http://localhost:3000` 即可使用。

### 建置正式靜態檔案 (Build for Production)

```bash
# 產生可部署的靜態網頁檔案於 dist/ 目錄
npm run build

# 本機預覽正式建置版本
npm run preview
```


---

## 快捷鍵一覽 Keyboard Shortcuts

| 快捷鍵 | 功能 |
| :--- | :--- |
| `1` – `4` | 選擇測驗選項 |
| `Enter` | 送出自由輸入答案／進入下一題 |
| `Z` | 切換內嵌 `2.1×` 光學放大鏡 |
| `F` | 切換藥品雙面／正面／背面視角 |
| `C` | 開啟並排影像對比視窗 |
| `/` | 於藥品圖鑑快速聚焦搜尋框 |
| `Esc` | 關閉檢視視窗或暫停測驗 |

---

## 技術架構 Tech Stack

- **React 19** + **TypeScript**
- **Vite 8** + **Tailwind CSS 4**
- **Lucide React** 圖示庫
- **Web Audio API** 輕量互動音效與 `localStorage` 本機進度儲存

---

## 資料來源與免責聲明

- 靈感與基礎互動架構參考自 [Winnie-Hsiung/Pharmacy-pill-id-game](https://github.com/Winnie-Hsiung/Pharmacy-pill-id-game)。
- 實拍藥品影像來源：美國國家醫學圖書館 **NIH NLM C3PI** 公開藥品影像資料庫；離線或影像載入失敗時將自動切換為內建高精細向量藥品圖示。
- **教育聲明**：本應用程式僅供藥學教育、國考複習與外觀辨識訓練使用，實際臨床調劑與用藥請一律以衛福部核准仿單、各醫療院所藥品資料及執業藥師專業判讀為準。
- Google AI Studio 協同製作。
