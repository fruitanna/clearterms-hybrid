# 需要使用者親自做的步驟（其餘全部由 agent 完成）

背景：ClearTerms 的程式碼已全部寫好，只差「用你的 Google 帳號建立 Firebase 專案」
這一步——VM 上沒有你的 Google 登入，agent 無法代做。全程免費、不綁卡，約 10 分鐘，
手機瀏覽器可完成。

## A. 建立 Firebase 專案並開通 AI Logic（約 6 分鐘）
1. 手機瀏覽器開 https://console.firebase.google.com ，用 vipfoob@gmail.com 登入。
2. 點「Create a project」（建立專案）→ 專案名稱填 `clearterms-hybrid` → 繼續；
   Google Analytics 那步可以關掉 → 建立專案，等它跑完。
3. 進專案後，左側選單找 **AI Logic**（在 Build／AI Services 分類下）→ 點 **Get started**。
4. 選 **Gemini Developer API**（畫面會寫 billing optional／免費）→ 依指示啟用 API。
   ⚠️ 不要選 Vertex AI／Agent Platform（那個要綁卡）；若任何畫面要求輸入付款方式，
   停下來截圖給主代理，不要輸入任何卡號。
5. 回專案首頁，點 **</>**（Web）圖示新增 Web App → App 名稱填 `clearterms-web` →
   註冊。它會顯示一段 `firebaseConfig = { apiKey: ..., authDomain: ..., ... }`，
   **把整段截圖或複製下來傳給主代理**（這不是秘密金鑰，是公開識別資訊）。

## B. App Check 設定（約 3 分鐘，agent 給你 Hosting 網址後才做）
- 主要路徑（正式站）：Firebase Console → App Check → 選 Web app →
  註冊 **reCAPTCHA v3**，網域填 agent 給你的 Hosting 網域；它會給一組 Site Key，
  把 Site Key 傳給主代理，agent 填進設定後重新部署，正式站就能用。
- 本機測試才需要 debug token：agent 若請你加，在 App Check → Apps →
  Manage debug tokens → Add token 貼上即可。

## C. GitHub 推 repo（二選一，約 2 分鐘）
- 方案 1（推薦）：在手機 GitHub App／網頁，於 fruitanna 帳號建一個空的 public repo
  名為 `clearterms-hybrid`（不要勾 README），然後告訴主代理，agent 用你的授權推。
  （若 agent 無法取得 push 權限，會改給你一段 `gh auth login` 的裝置碼流程。）
- 方案 2：agent 把 repo 打包成檔案給你，你在 GitHub 網頁用 Upload files 上傳。

## D. Devpost 加入與提交（約 5 分鐘，最後一步）
1. 開 https://firebasehybridaihackathon.devpost.com/ → 用你的 Devpost 帳號登入 →
   點 Join hackathon。
2. 進「My projects → Start a project」→ 依 agent 準備好的 `DEVPOST.md` 逐欄貼上
   （標題、說明、repo 連結、demo 連結、影片連結 agent 都會填好給你）。
3. 影片：agent 會產出 demo 影片檔並給你 YouTube 上傳步驟（需上傳到你的
   YouTube 帳號、設為公開、長度 ≤3 分鐘）；或你授權後由 agent 協助處理。
4. 檢查無誤後按 Submit。**截止：11/30 17:00 EST，目標 11/29 前交。**

## 你不需要做的事
寫程式、部署、錄影剪輯、寫提交文案——全部 agent 完成，你只做上面 A–D 的帳號動作。
