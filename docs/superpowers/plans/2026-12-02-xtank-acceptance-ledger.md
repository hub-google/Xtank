# XTANK Superpowers 接續清冊（2026-12-02）

> 基準 main: 8bf1468dd733366a491736739d42a2c074117294。需求權威：docs/24 最新需求、docs/33 正式驗收、docs/36 逐案測試、docs/37 功能凍結及 docs/34 史料。此清冊是執行與證據索引，不改動既有驗收門檻。舊版 PASS 不視為新 SHA PASS。

## 目前進度與優先序
- [ ] G01：單機/NPC 真實死亡、重生、瞄準、移動、自然結束。
- [ ] G02：房間、隊伍、三模式、AI 補位、重連、再戰。已重現 main 44ba939 的 send 例外；同一源碼在 8bf1468 未改。修復候選：src/online.js；保留原測試並追加兩案。實際 Actions #46817750338 239/240，部署跳過；#46819539874 更新版 244/245 PASS，同一 send 失敗，部署跳過。局部 Node 測試 RED 1/3 PASS → GREEN 3/3 PASS（源碼 blob 5d3acba57836cce8df90e326292d88c3d51bc307）。待分支完整 CI、瀏覽器及重連。
- [ ] G03：25 武器、11 道具、5 技能，實際事件、音效與交互；不能只以舊 7/6 覆蓋。
- [ ] G04：X/D/M/R/H/A/O/S 八車各角度、機庫、實戰、動畫、原作配對與人工審查；缺同版多角度原始資料與授權。
- [ ] G05：desk/chess/circuit 三地圖四向、俯視、出生/中央/物件細節、碰撞、AI 公平及三模式自然結束。
- [ ] G06：真 Auth、20 車、每車配裝及升級、跨登入／裝置持久化，實際 DB 交易。
- [ ] G07：商城、帳務冪等、25 武器／11 道具商品狀態、購買/扣款/入庫/裝備。
- [ ] G08：全部大廳與各頁按鈕、快捷鍵、手機觸控、畫質、HUD；全瀏覽器及實機 Safari。
- [ ] G09：社交、任務、成就、賽季、活動、營運和權限，真實隔離帳號測試。
- [ ] G10：安全、效能、資源釋放、Windows/LAN 交付範圍。公網常駐 WSS/TLS/DNS、不同網路真人及 8 真人正式交付依 docs/37 既有指示 DEFERRED_BY_USER；仍不算完整產品 PASS。
- [ ] 全案：同 SHA 72 矩陣、長測、實際畫面、DB、安全、原作人工審查，逐案證據齊備。

## 續作規則
每次先核對 main HEAD、未合併 PR、同 SHA Actions；先修 FAIL；再選下一個 NOT_RUN，按原案執行並填狀態、SHA、Run/Artifact、截圖、缺陷與審核日期。禁止刪除案例或降低標準。公網延後不阻塞非公網工作；本機 clone 因 DNS 不可用，使用 GitHub API 隔離分支及 CI。無獨立 subagent，不假稱獨立審查。docs/36 舊版禁止公開訪客及 7/6 規格已被 docs/24 最新規則取代，須保留原案並依新版更正具體驗收，不把遊客練習冒充真 Auth。

## docs/33 正式驗收條目索引
- [ ] REF-01：選定版本並盤點原作圖片、UI、坦克、地圖及戰鬥片段
- [ ] REF-02：固定原作／重製比較條件
- [ ] REF-03：來源與授權
- [ ] REF-04：復刻範圍盤點
- [ ] ART-01：首頁、登入、大廳、房間、機庫、商城、HUD、結算等全部主要畫面
- [ ] ART-02：8 車 X/D/M/R/H/A/O/S
- [ ] ART-03：25 武器、11 道具及其圖示
- [ ] ART-04：場景圖片、預覽圖、材質與光影
- [ ] ART-05：HUD 與各設定畫面
- [ ] ART-06：動畫及特效品質
- [ ] ART-07：人工復刻審查
- [ ] MAP-01：每張圖視覺對照
- [ ] MAP-02：場景物件完整
- [ ] MAP-03：地圖物理
- [ ] MAP-04：出生及目標點
- [ ] MAP-05：戰術與 AI
- [ ] MAP-06：地圖實戰與小地圖
- [ ] COM-01：8 車操作與手感
- [ ] COM-02：2 種玩家鏡頭
- [ ] COM-03：25 種武器個別效果
- [ ] COM-04：命中與受擊
- [ ] COM-05：11 道具與 5 技能
- [ ] COM-06：毀壞、死亡及重生
- [ ] COM-07：音效及戰場反饋
- [ ] COM-08：模式與交戰
- [ ] COM-09：戰鬥矩陣
- [ ] COM-10：多人畫面一致
- [ ] COM-11：原作戰鬥片段比較
- [ ] WEB-01：公開 HTTPS 網址直接開啟，JS/CSS/3D 資源零 404，無阻斷錯誤，重新整理可正常使用
- [ ] WEB-02：正式公開首頁顯示登入，登入成功後選擇自己的一台坦克並進入 AI 戰鬥、結算及再戰；本機 QA 訪客入口僅限 localhost 明確參數
- [ ] WEB-03：COM-09 全部通過
- [ ] WEB-04：Chrome、Edge、Firefox、實機 Safari 的 WebGL、鍵鼠、全螢幕、音效、快捷鍵、失焦、重新整理正常；WebKit 模擬不等於 Safari
- [ ] WEB-05：真實 Supabase Auth 與永久資料全流程，金幣／XP／購物交易一致且無密鑰外洩
- [ ] WEB-06：真實跨網 WSS、兩名以上真人完整對戰；8 人房滿載，重連、跨回合與房主離開正常
- [ ] WEB-07：§9 長測及故障測試通過
- [ ] WEB-08：社交、任務、成就、賽季、活動及營運權限逐項通過
- [ ] FUN-01（S02–S04）：註冊、登入、登出、密碼重設、匿名升級保留 player_id、玩家資料與主大廳每一按鈕均實際操作
- [ ] FUN-02（S05–S08）：八車機庫、旋轉預覽、能力比較、選車、配裝存取刪除、背包數量、商店購買、地圖模式選擇全部正確
- [ ] FUN-03（S09–S11）：公開／密碼房、房碼、搜尋、快速加入、房型分流、隊伍、準備、踢人、禁言、房主移交、倒數同步、觀戰及容量限制
- [ ] FUN-04（S12–S14）：HUD、設定、暫停、重設快捷鍵、死亡重生及 COM 細項全部通過；多人暫停不停止伺服器
- [ ] FUN-05（S15–S16）：自然結束、擊殺死亡助攻傷害旗分排名、金幣 XP、升級五屬性、配裝再戰；標準房不套用成長且獨立計賽季積分
- [ ] FUN-06（S17）：好友、搜尋、封鎖、私訊、公會及成員管理、信件通知、排行、賽季、任務、成就、活動及獎勵逐項操作
- [ ] FUN-07（S18）：停權／禁言、檢舉、維護模式、活動商品編輯、限權補償、交易稽核、規則版本查閱，普通玩家不能操作
- [ ] FUN-08：每頁可操作按鈕、連結、表單成功與失敗分支 100% 按實際清冊驗證，不可有無反應、佔位或死路
- [ ] PERF-01：8 條真 WSS 連線至少 30 分鐘，0 非預期斷線及阻斷錯誤；含跨回合，紀錄 RTT、tick、快照與錯誤
- [ ] PERF-02：連續遊玩 2 小時，0 崩潰，無持續性記憶體洩漏；提供時間序列與重複場景前後數據
- [ ] PERF-03：記錄 CPU/GPU/RAM/OS/瀏覽器/解析度與畫質；60 FPS 為既有設計目標；新增建議工程門檻為審核確認的一般桌面測試機在 1080p 中畫質完整 8 車交火的 p95 frame time ≤33.3ms（至少 95% 幀達約 30 FPS），不得以低畫質或靜態場景冒充高品質測試
- [ ] PERF-04：模擬低 FPS、失焦、CPU 停頓，權威時鐘仍正確；斷線 30 秒內恢復原席、逾時按規則；WSS/DB 故障顯示明確且訪客練習可獨立運作
- [ ] SEC-01：以測試帳號檢查瀏覽器／公開 bundle／請求，0 私密金鑰洩漏；F12 或偽造請求不能修改正式 HP、XP、COIN、戰績
- [ ] SEC-02：重送、雙擊、並行購買、重連及結算重試，0 重複扣款、發獎、座位或永久資產遺失；交易與 ledger 核對
- [ ] SEC-03：權限隔離、密碼重設、封鎖、房碼、速率限制、惡意封包、聊天、管理員限權、個資保護等按 PRD 逐項檢查
- [ ] SEC-04：0 阻斷流程錯誤、0 未處理重大 BUG；不得以隱藏入口或吞掉錯誤達標
- [ ] E2E-01／02／03 真實端到端（依 docs/33 §8）。
- [ ] §6 每資產／場景各維度至少 3/4，缺原作或未人工審查不得 PASS。
- [ ] 2026-11-30/12-01 新增 LOBBY-01、ROOM-01、FFA-01、FLAG-01、GARAGE-01、COM-NPC-BROWSER、GARAGE-02、CHAT-LOBBY、UI-JOURNEY-02 等補充條件。

## docs/36 逐案執行索引
以下 299 筆為原表中可解析的案例 ID 與名稱。均為本基準尚未逐案簽核（NOT_RUN）；不否認舊版本的有限測試證據。原表預期、優先級、層級仍有效，請直接對照原文。
| ID | 情境 | 本輪狀態 | 證據 |
|---|---|---|---|
| WEB-01 | **首頁首次開啟**：無登入狀態直接開正式 HTTPS 網址 | NOT_RUN | — |
| WEB-02 | **刷新與資源**：Ctrl+F5 重載、檢查 HTML/JS/CSS/3D/圖示 | NOT_RUN | — |
| WEB-03 | **發布版本**：檢查公開 /version.txt、GitHub commit 與 JS bundle | NOT_RUN | — |
| WEB-04 | **登入後頁序**：登入、選車、進大廳、返回、登出 | NOT_RUN | — |
| WEB-05 | **登入背景**：檢視桌面登入畫面並按 Esc、點背景 | NOT_RUN | — |
| WEB-06 | **大廳導覽**：依序開坦克、裝備、商城、帳號、社群、任務 | NOT_RUN | — |
| WEB-07 | **模式卡**：點選 FFA、TDM、FLAG_HOLD 三張卡 | NOT_RUN | — |
| WEB-08 | **無 WSS 狀態**：未設定正式多人主機進大廳 | NOT_RUN | — |
| WEB-09 | **可用性文字**：全頁檢查系統提示、表單、錯誤訊息 | NOT_RUN | — |
| WEB-10 | **手機版**：在 390×844 與 430×932 操作登入到大廳 | NOT_RUN | — |
| WEB-11 | **平板／桌面**：在 768×1024、1366×768、1920×1080 測試 | NOT_RUN | — |
| WEB-12 | **對比與鍵盤**：Tab 走訪所有可見欄位、按 Enter/Space | NOT_RUN | — |
| WEB-13 | **Chrome/Edge**：兩種正式瀏覽器版本載入、操作、重開 | NOT_RUN | — |
| WEB-14 | **Firefox/WebKit**：Firefox 及 WebKit 自動化走訪主要流程 | NOT_RUN | — |
| WEB-15 | **瀏覽器禁用 WebGL**：模擬 WebGL 建構失敗 | NOT_RUN | — |
| WEB-16 | **頁面重新整理**：登入後在機庫／商城／房間按重新整理 | NOT_RUN | — |
| WEB-17 | **按鈕清冊**：逐頁點每個顯示按鈕、輸入欄與彈窗 | NOT_RUN | — |
| AUTH-01 | **既有信箱重新註冊**：在新帳號頁輸入已註冊且驗證的 QA 信箱 | NOT_RUN | — |
| AUTH-02 | **既有信箱正常登入**：在登入頁輸入 QA 已有帳密 | NOT_RUN | — |
| AUTH-03 | **真正全新信箱註冊**：隔離且未使用的測試信箱，填合法密碼與確認 | NOT_RUN | — |
| AUTH-04 | **無立即 session 註冊**：模擬需要信箱確認而未回 access_token | NOT_RUN | — |
| AUTH-05 | **新帳號首次 profile**：全新註冊後初始化 player API | NOT_RUN | — |
| AUTH-06 | **分頁切換**：來回點「登入／建立新帳號」 | NOT_RUN | — |
| AUTH-07 | **新密碼不足八字**：註冊填 6 或 7 字密碼 | NOT_RUN | — |
| AUTH-08 | **確認密碼不一致**：兩欄填不同的合法密碼 | NOT_RUN | — |
| AUTH-09 | **非法信箱**：輸入缺 @ 或格式錯誤信箱 | NOT_RUN | — |
| AUTH-10 | **錯誤密碼**：使用已註冊信箱但錯誤密碼登入 | NOT_RUN | — |
| AUTH-11 | **尚未驗證信箱**：用未驗證 QA 測試帳號登入 | NOT_RUN | — |
| AUTH-12 | **註冊遭停用**：在 mock Auth 回傳 signup_disabled | NOT_RUN | — |
| AUTH-13 | **註冊次數限制**：Auth 回 429／over_email_send_rate_limit | NOT_RUN | — |
| AUTH-14 | **密碼忘記**：輸入已註冊信箱並點忘記密碼 | NOT_RUN | — |
| AUTH-15 | **不存在信箱重設**：針對不存在信箱送重設要求 | NOT_RUN | — |
| AUTH-16 | **密碼重設完成**：點收到的正式 recovery 連結，兩次輸入新密碼 | NOT_RUN | — |
| AUTH-17 | **無效／過期重設連結**：開啟無效、過期、重用的重設連結 | NOT_RUN | — |
| AUTH-18 | **未提交重設**：進重設頁後直接關閉或按取消 | NOT_RUN | — |
| AUTH-19 | **瀏覽器重新開啟**：登入後關閉分頁再回來 | NOT_RUN | — |
| AUTH-20 | **Refresh token 更新**：模擬 access token 過期後刷新 | NOT_RUN | — |
| AUTH-21 | **登出**：登入後登出且重新整理 | NOT_RUN | — |
| AUTH-22 | **雙裝置同帳號**：同一 QA 身份兩個瀏覽器登入 | NOT_RUN | — |
| AUTH-23 | **匿名訪客限制**：正式 HTTPS 嘗試 qa_guest=1 與匿名入口 | NOT_RUN | — |
| AUTH-24 | **手機／桌面輸入**：切換密碼顯示、自動填入、輸入法、Enter | NOT_RUN | — |
| AUTH-25 | **註冊失敗網路中斷**：POST signup 中斷或超時 | NOT_RUN | — |
| AUTH-26 | **密碼不進紀錄**：檢查頁面 console、Actions log、artifact、DB log | NOT_RUN | — |
| PROFILE-01 | **初次建立玩家檔**：全新 Auth 身份登入、初始化兩次 | NOT_RUN | — |
| PROFILE-02 | **等級與 XP 顯示**：打開玩家總覽及大廳 | NOT_RUN | — |
| PROFILE-03 | **錢包餘額**：登入及完成購買、戰局後查看金幣 | NOT_RUN | — |
| PROFILE-04 | **個人資料修改**：修改合法暱稱與個人偏好 | NOT_RUN | — |
| PROFILE-05 | **重名與非法暱稱**：輸入空白、過長、特殊字元 | NOT_RUN | — |
| PROFILE-06 | **歷史交易**：開啟 ledger，對比 DB 訂單／獎勵 | NOT_RUN | — |
| PROFILE-07 | **歷史戰績**：打開個人比賽紀錄 | NOT_RUN | — |
| PROFILE-08 | **伺服器錯誤**：故意令 player API 5xx | NOT_RUN | — |
| PROFILE-09 | **跨裝置設定同步**：更換瀏覽器登入、查看已保存設定 | NOT_RUN | — |
| GARAGE-01 | **首台坦克**：登入全新帳號建第一台 X 車 | NOT_RUN | — |
| GARAGE-02 | **八種車型**：依序建立／預覽 X D M R H A O S | NOT_RUN | — |
| GARAGE-03 | **同型兩台隔離**：建立兩台 X 車，只升其中一台 | NOT_RUN | — |
| GARAGE-04 | **二十台上限**：建滿 20 台後建立第 21 台 | NOT_RUN | — |
| GARAGE-05 | **並行建車上限**：兩個裝置同時在第 19 台新增兩台 | NOT_RUN | — |
| GARAGE-06 | **切換選用坦克**：從 A 車改選 B 車進大廳 | NOT_RUN | — |
| GARAGE-07 | **重登入需選車**：登出重新登入 | NOT_RUN | — |
| GARAGE-08 | **3D 模型拖曳**：機庫滑鼠左右拖曳、切換車型 | NOT_RUN | — |
| GARAGE-09 | **3D 渲染失敗**：禁用 WebGL 後進機庫 | NOT_RUN | — |
| GARAGE-10 | **五屬性升級**：速度/攻擊/防禦/護盾/碰撞各升一點 | NOT_RUN | — |
| GARAGE-11 | **超過十級**：各屬性達 Lv10 再按升級 | NOT_RUN | — |
| GARAGE-12 | **點數不足**：升級點數 0 時要求升級 | NOT_RUN | — |
| GARAGE-13 | **無主車升級**：偽造別人 vehicle_id 呼叫 upgrade | NOT_RUN | — |
| GARAGE-14 | **升級競速**：兩分頁同時消耗最後一點升級點 | NOT_RUN | — |
| GARAGE-15 | **戰鬥屬性套用**：選用具碰撞與護盾升級的車開練習與成長房 | NOT_RUN | — |
| GARAGE-16 | **換車後回大廳**：從商城／大廳返回車庫換車 | NOT_RUN | — |
| EQUIP-01 | **初始裝備**：建立新坦克後查看預設武器 | NOT_RUN | — |
| EQUIP-02 | **七格武器**：把合法武器配置到 1–7 格 | NOT_RUN | — |
| EQUIP-03 | **六格道具**：裝備 F1–F6 六種合法道具 | NOT_RUN | — |
| EQUIP-04 | **第七道具欄**：檢查預留欄位 | NOT_RUN | — |
| EQUIP-05 | **未持有武器**：偽造裝上沒有買過的武器 | NOT_RUN | — |
| EQUIP-06 | **未持有道具**：偽造不存在或數量為零的 item_id | NOT_RUN | — |
| EQUIP-07 | **個別坦克隔離**：A/B 車選不同武器與道具 | NOT_RUN | — |
| EQUIP-08 | **配裝儲存讀取**：建立、儲存、載入一份配裝 | NOT_RUN | — |
| EQUIP-09 | **多份配裝選用**：兩套配裝互切，檢查被選方案 | NOT_RUN | — |
| EQUIP-10 | **刪除配裝**：刪除未使用／使用中配裝 | NOT_RUN | — |
| EQUIP-11 | **正式房物品預留**：在權威房開始時鎖定配裝與耗材數量 | NOT_RUN | — |
| EQUIP-12 | **死亡或中止耗材**：戰鬥死亡、中止、結算後核對庫存 | NOT_RUN | — |
| EQUIP-13 | **不同車型重配**：同一型號不同 vehicle_id 交替登入 | NOT_RUN | — |
| SHOP-01 | **商店商品載入**：開商城及分類武器／道具 | NOT_RUN | — |
| SHOP-02 | **分類正確**：切全部/武器/道具 | NOT_RUN | — |
| SHOP-03 | **正常購買**：QA 帳號有餘額購買一件合法商品 | NOT_RUN | — |
| SHOP-04 | **取消購買**：在確認對話框按取消 | NOT_RUN | — |
| SHOP-05 | **不足額**：用比餘額貴的商品購買 | NOT_RUN | — |
| SHOP-06 | **重複送單**：同 idempotency key 重送 100 次 | NOT_RUN | — |
| SHOP-07 | **雙裝置同時購買**：同玩家並行購買超出總餘額 | NOT_RUN | — |
| SHOP-08 | **網路中斷續購**：結帳回覆中斷後按原單重試 | NOT_RUN | — |
| SHOP-09 | **商品異動價格**：交易完成後調整 catalog 價格 | NOT_RUN | — |
| SHOP-10 | **下架或未開賣**：對下架／未到時間 offer 下單 | NOT_RUN | — |
| SHOP-11 | **客戶端改價**：改寫 POST 單價、數量、幣別 | NOT_RUN | — |
| SHOP-12 | **背包上限**：超過物品 stackSize 或最大持有量 | NOT_RUN | — |
| SHOP-13 | **交易稽核**：對比 wallet ledger inventory orders | NOT_RUN | — |
| SHOP-14 | **單機禁止收入**：以 QA 本機 AI 勝利後重整錢包 | NOT_RUN | — |
| SHOP-15 | **回補後顯示**：商城購買後回機庫、背包及返回商城 | NOT_RUN | — |
| SHOP-16 | **商城失敗提示**：DB 5xx、超時或被限權時點購買 | NOT_RUN | — |
| LOBBY-01 | **選車後顯示大廳**：成功選定一台車後關閉機庫 | NOT_RUN | — |
| LOBBY-02 | **大廳模式選擇**：依次點 FFA/TDM/FLAG_HOLD 卡 | NOT_RUN | — |
| LOBBY-03 | **建立房間入口**：點建立房間、取消、再次打開 | NOT_RUN | — |
| LOBBY-04 | **角色切換**：點左側坦克回機庫換車 | NOT_RUN | — |
| LOBBY-05 | **大廳聊天室登入**：已選車帳號連線聊天室 | NOT_RUN | — |
| LOBBY-06 | **兩帳號聊天**：A 發訊息 B 於 3s 輪詢內讀到 | NOT_RUN | — |
| LOBBY-07 | **聊天室注入**：發含 script、HTML、特殊符號訊息 | NOT_RUN | — |
| LOBBY-08 | **聊天室限頻**：1.5 秒內連續兩次發文 | NOT_RUN | — |
| LOBBY-09 | **無車匿名發文**：無帳號或未選車呼叫聊天室 RPC | NOT_RUN | — |
| LOBBY-10 | **禁言功能**：被禁言的玩家送訊息 | NOT_RUN | — |
| LOBBY-11 | **斷線重試聊天室**：聊天輪詢時網路斷線後恢復 | NOT_RUN | — |
| ROOM-01 | **一人四席 AI 房**：新玩家選車→建立 4 人房→開始 | NOT_RUN | — |
| ROOM-02 | **兩／八席 AI 房**：建立 2/8 人練習房 | NOT_RUN | — |
| ROOM-03 | **TDM AI 平衡**：四席或八席 TDM，只有一真人 | NOT_RUN | — |
| ROOM-04 | **FLAG_HOLD AI 房**：單真人建奪旗 AI 房 | NOT_RUN | — |
| ROOM-05 | **房間資料**：建房填名稱、人數、模式、地圖、時間、旗分 | NOT_RUN | — |
| ROOM-06 | **不先開始**：創建 AI 等候房後停留、退出 | NOT_RUN | — |
| ROOM-07 | **公開 WSS 未部署**：無正式公共主機打開大廳 | NOT_RUN | — |
| ROOM-08 | **真人建房取得房碼**：在正式 WSS 建公開房 | NOT_RUN | — |
| ROOM-09 | **房間人數上限**：設 2/4/8 人，滿員後再加入 | NOT_RUN | — |
| ROOM-10 | **有密碼房**：設密碼，另一人錯密碼／正密碼加入 | NOT_RUN | — |
| ROOM-11 | **房主修改設定**：房主改時間、模式、地圖、規則、席位 | NOT_RUN | — |
| ROOM-12 | **非房主改設定**：非房主送 start 或 settings | NOT_RUN | — |
| ROOM-13 | **真人單席補 AI**：4 人房只有一真人開始 | NOT_RUN | — |
| ROOM-14 | **真人逐步加入**：4 人房兩真人／三真人開始 | NOT_RUN | — |
| ROOM-15 | **全真人房**：8 真人加入同房並開戰 | NOT_RUN | — |
| ROOM-16 | **隊伍切換與平衡**：TDM/FLAG_HOLD 選紅/藍，房主開場 | NOT_RUN | — |
| ROOM-17 | **準備倒數**：所有需要準備的真人 READY，房主按開始 | NOT_RUN | — |
| ROOM-18 | **房主離開移交**：房主斷線或主動離開 | NOT_RUN | — |
| ROOM-19 | **踢人／禁言**：房主對同房玩家禁言、解禁、踢人 | NOT_RUN | — |
| ROOM-20 | **跨房重連**：玩家斷線重連且改房間 | NOT_RUN | — |
| ROOM-21 | **快速匹配**：公開房選快速配對並指定房型 | NOT_RUN | — |
| ROOM-22 | **觀戰模式**：以合法觀戰者進房、離開 | NOT_RUN | — |
| COM-01 | **72 組起始矩陣**：8 種坦克×3 模式×3 地圖共 72 組 | NOT_RUN | — |
| COM-02 | **WASD 加減速**：前進、後退、左移、右移、放開鍵 | NOT_RUN | — |
| COM-03 | **一人稱瞄準**：滑鼠移動、左鍵與 Space 發射 | NOT_RUN | — |
| COM-04 | **五種鏡頭**：依 C 或指定快捷鍵切換全部視角 | NOT_RUN | — |
| COM-05 | **遊戲畫面 HUD**：檢查 HP、盾、準星、時鐘、比分、武器、道具、小地圖 | NOT_RUN | — |
| COM-06 | **第一人稱出生**：進新場、死亡重生再瞄準 | NOT_RUN | — |
| COM-07 | **實際命中 NPC**：正常滑鼠瞄準射擊 AI | NOT_RUN | — |
| COM-08 | **碰撞造成傷害**：兩車以相對速度撞擊 | NOT_RUN | — |
| COM-09 | **碰撞升級效果**：不同碰撞升級等級撞擊同型車 | NOT_RUN | — |
| COM-10 | **車體尺度與地圖**：核對坦克 1.5×1.5、地圖 300×300 | NOT_RUN | — |
| COM-11 | **碰牆與障礙**：高速撞牆、箱子、地圖邊界 | NOT_RUN | — |
| COM-12 | **護盾與血量**：連續被攻擊直到盾為 0、HP 為 0 | NOT_RUN | — |
| COM-13 | **友軍傷害**：TDM 對隊友開火或碰撞 | NOT_RUN | — |
| COM-14 | **死亡與重生**：玩家與 AI 遭擊殺、等待重生 | NOT_RUN | — |
| COM-15 | **AI 尋路與射擊**：八車在 desk/chess/circuit 追玩家 | NOT_RUN | — |
| COM-16 | **暫停和返回**：按 P、Esc、恢復、返回 | NOT_RUN | — |
| COM-17 | **失焦及視窗縮放**：交戰中切換分頁、縮放及恢復 | NOT_RUN | — |
| COM-18 | **畫質與 FPS**：切低/中/高畫質、低 FPS 注入 | NOT_RUN | — |
| ARM-01 | **颶風砲 hurricane**：瞄準 AI 使用初始直射武器擊中 | NOT_RUN | — |
| ARM-02 | **死亡騎士 death_knight**：D 車選用對應武器射擊 | NOT_RUN | — |
| ARM-03 | **火神炮 vulcan**：R 車連續按射擊鍵 | NOT_RUN | — |
| ARM-04 | **電漿炮 plasma**：S 車連射並射擊 AI | NOT_RUN | — |
| ARM-05 | **化學炮 chemical**：曲射砲擊掩體前／後 AI | NOT_RUN | — |
| ARM-06 | **離子導彈 ion_missile**：對可見 AI 鎖定、失鎖和導引命中 | NOT_RUN | — |
| ARM-07 | **地雷 mine**：埋放地雷、敵方踩踏、自己死亡 | NOT_RUN | — |
| ARM-08 | **七鍵切換**：每種武器都以 1–7 切換並發射 | NOT_RUN | — |
| ARM-09 | **冷卻與彈藥**：在冷卻時間內連按發射 | NOT_RUN | — |
| ARM-10 | **未裝備武器**：客戶端按沒有裝備的武器快捷鍵 | NOT_RUN | — |
| ARM-11 | **遮蔽物驗證**：朝牆後方敵人直射、曲射 | NOT_RUN | — |
| ARM-12 | **傷害唯一性**：重放同個攻擊封包／攻擊 ID | NOT_RUN | — |
| ARM-13 | **射擊及爆炸畫面**：逐武器錄製 5 秒發射／命中畫面 | NOT_RUN | — |
| ITEM-01 | **修理 repair F1**：受傷後使用維修、滿血時再按 | NOT_RUN | — |
| ITEM-02 | **加速 speed_boost F2**：使用並在效果結束後量速度 | NOT_RUN | — |
| ITEM-03 | **補盾 shield_cell F3**：護盾受損／已滿時使用 | NOT_RUN | — |
| ITEM-04 | **雷達 radar_ping F4**：使用並觀察敵方位置顯示 | NOT_RUN | — |
| ITEM-05 | **煙霧 smoke F5**：施放後觀察不同視角 | NOT_RUN | — |
| ITEM-06 | **團隊維修 team_repair F6**：TDM 友方受傷後施放 | NOT_RUN | — |
| ITEM-07 | **冷卻中重複按**：同一個道具快速連按 10 次 | NOT_RUN | — |
| ITEM-08 | **空庫存操作**：道具數量為 0 或未裝備 | NOT_RUN | — |
| ITEM-09 | **重生次數**：死亡後重新復活再使用消耗型道具 | NOT_RUN | — |
| ITEM-10 | **斷線後效果**：道具正在生效時斷網重連 | NOT_RUN | — |
| ITEM-11 | **購物與耗材同步**：購物後配裝、打正式房、結算 | NOT_RUN | — |
| SKILL-01 | **Nitro 傷害加成**：X/M 車按 E 再命中同型 AI | NOT_RUN | — |
| SKILL-02 | **Accel 移動加成**：D 車按 E 並量速度 | NOT_RUN | — |
| SKILL-03 | **Defense 防禦**：R/H/O 按 E 再受到同武器傷害 | NOT_RUN | — |
| SKILL-04 | **Radar 雷達**：A 車按 E 接近敵人 | NOT_RUN | — |
| SKILL-05 | **Invisible 隱身**：S 車按 E 並從另一玩家視角觀察 | NOT_RUN | — |
| SKILL-06 | **低血量啟用**：血量低於技能門檻時按 E | NOT_RUN | — |
| SKILL-07 | **技能持續與耗血**：按 E 後逐秒觀察 HP 與狀態 | NOT_RUN | — |
| SKILL-08 | **冷卻反覆按**：技能冷卻中連按 E | NOT_RUN | — |
| SKILL-09 | **死亡後技能**：技能中死亡／重生 | NOT_RUN | — |
| MAP-01 | **巨型書桌 desk**：三模式逐一開戰 | NOT_RUN | — |
| MAP-02 | **棋盤 chess**：三模式逐一開戰 | NOT_RUN | — |
| MAP-03 | **電路板 circuit**：三模式逐一開戰 | NOT_RUN | — |
| MAP-04 | **地圖尺寸**：三圖量測長寬與初始速度穿越時間 | NOT_RUN | — |
| MAP-05 | **出生點障礙**：八車各地圖出生及重生 100 次 | NOT_RUN | — |
| MAP-06 | **旗與出生安全**：FLAG_HOLD 反覆重生、檢視旗點 | NOT_RUN | — |
| MAP-07 | **地圖預覽一致**：大廳預覽 vs 實際障礙位置 | NOT_RUN | — |
| MAP-08 | **AI 到達性**：玩家站在掩體與地圖邊緣引誘 AI | NOT_RUN | — |
| MAP-09 | **座標與物件順序**：相同 seed 兩個客戶端進圖 | NOT_RUN | — |
| MAP-10 | **紅藍勝率偏差**：成對 seed、互換紅藍起點，統計多場 | NOT_RUN | — |
| MAP-11 | **地圖視覺對照**：三圖原作參考與實際 3D 俯視、全景、近景 | NOT_RUN | — |
| MODE-01 | **FFA 10 分鐘**：預設規則進行到 600 秒 | NOT_RUN | — |
| MODE-02 | **FFA 不提前結束**：10 分鐘內已擊殺 12 人以上 | NOT_RUN | — |
| MODE-03 | **FFA 時間調整**：分別建立 1、10、60 分鐘房 | NOT_RUN | — |
| MODE-04 | **TDM 4v4**：八人紅藍隊開戰 | NOT_RUN | — |
| MODE-05 | **TDM 勝利**：達 30 分或自然時間結束 | NOT_RUN | — |
| MODE-06 | **奪旗初始**：FLAG_HOLD、目標 5 分開戰 | NOT_RUN | — |
| MODE-07 | **持旗返回基地**：玩家取得旗幟後返回自己隊伍基地 | NOT_RUN | — |
| MODE-08 | **得分後重生旗幟**：第一面旗幟送達基地 | NOT_RUN | — |
| MODE-09 | **持旗者死亡**：持旗期間死亡 | NOT_RUN | — |
| MODE-10 | **其他人撿旗**：持旗者死亡後另一名玩家拾取落旗 | NOT_RUN | — |
| MODE-11 | **旗分上限**：房主設定 1、5、20 分 | NOT_RUN | — |
| MODE-12 | **雙人搶旗競態**：兩人在同一 tick 撿同一旗 | NOT_RUN | — |
| MODE-13 | **成長／公平房**：相同角色分別進 growth / standard 房 | NOT_RUN | — |
| MODE-14 | **AI 補位公平**：4 人房 1 真人 3 AI 反覆開局 | NOT_RUN | — |
| RESULT-01 | **自然結束 FFA**：實際擊殺到時間結束 | NOT_RUN | — |
| RESULT-02 | **自然結束 TDM**：雙隊達分數限制或時間到 | NOT_RUN | — |
| RESULT-03 | **自然結束奪旗**：一隊達旗分目標 | NOT_RUN | — |
| RESULT-04 | **觀察結果介面**：比較比賽前後擊殺／死亡／助攻／傷害 | NOT_RUN | — |
| RESULT-05 | **正式結算 DB**：多人正式房自然結束 | NOT_RUN | — |
| RESULT-06 | **同局重送結算**：對同 roundId 重送 100 次 | NOT_RUN | — |
| RESULT-07 | **持久化 outbox**：DB 結算失敗後復原、重送 | NOT_RUN | — |
| RESULT-08 | **單真人正式房**：有 1 真人＋AI 完賽 | NOT_RUN | — |
| RESULT-09 | **本機練習**：單人 AI 遊戲結果介面返回 | NOT_RUN | — |
| RESULT-10 | **回房間／回大廳**：戰後點重新開戰、回房間或返回大廳 | NOT_RUN | — |
| RESULT-11 | **多人再戰同步**：同房多人各自決定回房間 | NOT_RUN | — |
| RESULT-12 | **刷新後永久資料**：領獎、關分頁、重新登入 | NOT_RUN | — |
| RESULT-13 | **故障中止賽事**：權威伺服器掉線、中途重啟 | NOT_RUN | — |
| RESULT-14 | **比賽紀錄核對**：查 match receipt 與交易帳本 | NOT_RUN | — |
| SOCIAL-01 | **好友搜尋**：輸入正常玩家名稱 3 字以上搜尋 | NOT_RUN | — |
| SOCIAL-02 | **發送好友邀請**：A 邀 B、B 接受或拒絕 | NOT_RUN | — |
| SOCIAL-03 | **重複好友邀請**：同一對玩家重送邀請 | NOT_RUN | — |
| SOCIAL-04 | **解除好友與封鎖**：解除／封鎖／解封玩家 | NOT_RUN | — |
| SOCIAL-05 | **私人訊息**：A 私聊 B，B 查列表 | NOT_RUN | — |
| SOCIAL-06 | **全域禁言**：管理員設全域禁言後對大廳／房間發話 | NOT_RUN | — |
| SOCIAL-07 | **公會建立**：合法玩家建立公會、檢查名稱重複 | NOT_RUN | — |
| SOCIAL-08 | **公會加入與退出**：B 申請加入、退出，再次加入 | NOT_RUN | — |
| SOCIAL-09 | **公會管理**：會長任命、移交、踢人或解散 | NOT_RUN | — |
| SOCIAL-10 | **公會聊天**：兩成員發話、第三非成員嘗試讀取 | NOT_RUN | — |
| SOCIAL-11 | **信件與附件**：系統信領附件、重複點 100 次 | NOT_RUN | — |
| SOCIAL-12 | **通知列表**：新好友邀請、房間事件、系統通知 | NOT_RUN | — |
| SOCIAL-13 | **賽季排行**：切 FFA/TDM/FLAG_HOLD、賽季 | NOT_RUN | — |
| SOCIAL-14 | **跨賽季歷史**：新賽季開始、查舊賽季榜單 | NOT_RUN | — |
| QUEST-01 | **任務列表**：從大廳開任務頁 | NOT_RUN | — |
| QUEST-02 | **任務實際進度**：官方對戰執行任務行為 | NOT_RUN | — |
| QUEST-03 | **每日任務刷新**：跨日期前後完成相同任務 | NOT_RUN | — |
| QUEST-04 | **每週任務刷新**：跨週次並重試同結果 | NOT_RUN | — |
| QUEST-05 | **已領任務重按**：對同一任務領獎 100 次 | NOT_RUN | — |
| QUEST-06 | **成就列表**：達成擊殺、勝場或指定門檻 | NOT_RUN | — |
| QUEST-07 | **成就重複結果**：同場結算回放 | NOT_RUN | — |
| QUEST-08 | **限時活動尚未開始**：在活動開始前嘗試參加或領取 | NOT_RUN | — |
| QUEST-09 | **限時活動已結束**：過期後要求領活動獎勵 | NOT_RUN | — |
| QUEST-10 | **活動領獎**：符合資格時正確領一次 | NOT_RUN | — |
| QUEST-11 | **頁面錯誤回復**：任務／活動 API 暫時失敗 | NOT_RUN | — |
| ADMIN-01 | **後台權限顯示**：普通玩家與管理員分別登入 | NOT_RUN | — |
| ADMIN-02 | **直接呼叫管理 RPC**：普通玩家使用 F12 偽造後台請求 | NOT_RUN | — |
| ADMIN-03 | **管理員階層**：不同角色操作僅屬自己權限的功能 | NOT_RUN | — |
| ADMIN-04 | **玩家停權**：停權 QA 玩家後嘗試登入官方房 | NOT_RUN | — |
| ADMIN-05 | **玩家解封**：管理員解除 QA 停權 | NOT_RUN | — |
| ADMIN-06 | **玩家禁言／解禁**：設定 5 分鐘禁言及解除 | NOT_RUN | — |
| ADMIN-07 | **玩家檢舉**：提報與查閱檢舉記錄 | NOT_RUN | — |
| ADMIN-08 | **維護模式**：管理員啟用維護模式並連接 WSS | NOT_RUN | — |
| ADMIN-09 | **活動上架編輯**：新增／編輯／下架測試活動 | NOT_RUN | — |
| ADMIN-10 | **商城商品編輯**：管理員變更測試價、數量、販售期間 | NOT_RUN | — |
| ADMIN-11 | **金幣補償**：授權管理員補償 QA 玩家 | NOT_RUN | — |
| ADMIN-12 | **XP 補償**：授權管理員加 XP | NOT_RUN | — |
| ADMIN-13 | **道具補償**：授權管理員贈測試道具 | NOT_RUN | — |
| ADMIN-14 | **補償重放**：同管理操作 id 重送 100 次 | NOT_RUN | — |
| ADMIN-15 | **規則版本查閱**：查閱現行 ruleset 版本 | NOT_RUN | — |
| ADMIN-16 | **營運稽核**：比較管理操作與 audit logs | NOT_RUN | — |
| SEC-01 | **JWT 與身分隔離**：A 用自己 token 修改 B 的坦克／背包 | NOT_RUN | — |
| SEC-02 | **未登入私有 API**：直接呼叫車庫、聊天室、商城及玩家檔 RPC | NOT_RUN | — |
| SEC-03 | **跨玩家車輛 ID**：A 以 B 的車 ID 進正式房 | NOT_RUN | — |
| SEC-04 | **一人多個正式席位**：相同 access token 並行開 2 條控制連線 | NOT_RUN | — |
| SEC-05 | **舊 socket 控制**：被替代 socket 重放移動或射擊封包 | NOT_RUN | — |
| SEC-06 | **偽造金幣／HP**：客戶端改 localStorage、JS、HTTP body | NOT_RUN | — |
| SEC-07 | **偽造命中**：客戶端自報射中／修改彈體位置 | NOT_RUN | — |
| SEC-08 | **XSS 防護**：玩家名稱／聊天室含 HTML、script、emoji | NOT_RUN | — |
| SEC-09 | **密碼與 token 隱私**：搜尋 repo bundle、Console、Actions artifact | NOT_RUN | — |
| SEC-10 | **密碼重設權限**：過期或別人的 recovery token 嘗試改密碼 | NOT_RUN | — |
| SEC-11 | **服務端錯誤處理**：注入 DB 5xx、429、延遲、斷網 | NOT_RUN | — |
| SEC-12 | **斷線 10／29／35 秒**：官方房不同時間斷線重連 | NOT_RUN | — |
| SEC-13 | **高延遲與封包遺失**：模擬 50/150/250ms 與 2% loss | NOT_RUN | — |
| SEC-14 | **惡意 WebSocket 封包**：發亂序、超長、無效指令和高頻封包 | NOT_RUN | — |
| SEC-15 | **原子購買與恢復**：交易中殺掉 API，重啟補送 | NOT_RUN | — |
| SEC-16 | **官方結算重入**：多台伺服器重送相同結果 | NOT_RUN | — |
| SEC-17 | **操作審計**：管理員、商城、結算紀錄整合 | NOT_RUN | — |
| SEC-18 | **權限檢視**：檢查公開資料表 RLS／SECURITY DEFINER RPC | NOT_RUN | — |
| PERF-01 | **首次載入性能**：正式站冷快取與熱快取載入三次 | NOT_RUN | — |
| PERF-02 | **戰場 FPS**：1080p、8 車持續交火，量 p95 frame time | NOT_RUN | — |
| PERF-03 | **低端 GPU**：SwiftShader／低畫質環境進三張地圖 | NOT_RUN | — |
| PERF-04 | **記憶體長測**：同一頁 2 小時戰鬥與切換頁面 | NOT_RUN | — |
| PERF-05 | **八人 WSS 30 分**：8 真人模擬用 WebSocket 30 分鐘 | NOT_RUN | — |
| PERF-06 | **跨回合循環**：100 次開房、結算、再戰、離房 | NOT_RUN | — |
| PERF-07 | **斷網後回復**：在聊天室、商店、戰鬥斷網恢復 | NOT_RUN | — |
| PERF-08 | **行動裝置觸控**：手機按鍵觸控移動、瞄準、射擊 | NOT_RUN | — |
| PERF-09 | **不同 OS 瀏覽器**：Windows/macOS/Android/iOS 測試 | NOT_RUN | — |
| PERF-10 | **網站流量限制**：多個瀏覽器同時開聊天室／登入頁 | NOT_RUN | — |
| PERF-11 | **日誌及部署回歸**：每次發布有 screenshot、commit、RunId | NOT_RUN | — |
| NATIVE-01 | **EXE 打包與 SHA**：Windows runner 下載最新 EXE Artifact | NOT_RUN | — |
| NATIVE-02 | **原生視窗啟動**：Windows 10/11 雙版本開啟 Portable EXE | NOT_RUN | — |
| NATIVE-03 | **三種解析度**：1366×768、1920×1080、全螢幕 | NOT_RUN | — |
| NATIVE-04 | **LAN 主機啟動**：由 EXE 點開啟 LAN 主機 | NOT_RUN | — |
| NATIVE-05 | **雙 EXE 加入**：獨立 Windows 視窗各登入一名玩家 | NOT_RUN | — |
| NATIVE-06 | **EXE 72 組**：八車×三圖×三模式完整進房 | NOT_RUN | — |
| NATIVE-07 | **原生音效／輸入**：測試鍵盤、滑鼠鎖定、全螢幕、音效 | NOT_RUN | — |
| NATIVE-08 | **EXE 返回與再戰**：死亡結算後返回房間，再打一場 | NOT_RUN | — |
| NATIVE-09 | **原生版本更新**：舊版 EXE 接入新 protocol | NOT_RUN | — |

## 立即續作
1. 修復候選提交後取得 CI，若失敗先讀最後 Log。2. 真實畫面取得後按 ART/MAP/COM 逐項審視，與史料並排；缺史料不可假簽核。3. 補全功能與正式帳號流程、長測、原生交付。4. 每輪更新清冊或 issue，直到全部適用必驗通過。
