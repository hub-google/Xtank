# X-TANK ONLINE（X 坦克）

<!-- XTANK_PROGRESS_START -->

- **12/07 七項功能續修：** Run #47846877771 發現技能計時變數漏宣告，導致對戰更新失敗；已修正（24b28f6），直接執行現行模擬：1.95 秒 HP 100、2 秒 96、6 秒 88；999 個等級門檻皆正確，1 級擊殺 999 級得 259081 XP。已同步修正舊 Space 道具測試、補隊伍得分經驗測試、聊天室／排行榜點名稱戰績與頭頂等級顯示。資料庫戰績識別碼遷移成功。完整 CI 與正式網站發布仍需確認；本機 AI 練習不入庫、正式 WSS 暫緩。

- **12/07 大廳操作／戰鬥／獨立養成／戰績（使用者本輪七項）：** 主程式及回歸已提交 `b154f27e6b86ef1fbca51d6650a29ecced0cf67b`，[發布與回歸 Run #47846877771](https://github.com/hub-google/Xtank/actions/runs/47846877771) queued。大廳快捷鍵與全螢幕／視窗選項、Space 射擊、Q 道具、E 或 HUD 技能切換；技能每2秒扣4 HP，保留6秒持續／20秒冷卻。每車獨立1–999級、每級1點，五項屬性可配點，經驗門檻100+20×(等級−1)，1級擊殺999級得259081 XP，奪旗得分隊伍每人200 XP。頭頂名字與陣營色條、房主配色、個人戰績與點選玩家查詢已接入。兩項 Supabase 遷移已實際執行成功，SQL 門檻及 JS XP 公式抽驗成功、修改程式靜態語法核對通過；完整瀏覽器／端到端驗收與最新 Pages 發布待核對。AI 本機練習只顯示試算 XP，不永久入庫；正式權威主機結算才保存，公網 WSS 依既有要求暫緩。下輪優先確認新功能回歸、真實帳號每車隔離及正式結算，非已通過項不重跑。


- **12/07 22:32 起選車介面修正：** 新帳號八車完整兩頁、已擁有車與未建立車型共同分頁，建立不再輸入車名，帳號暱稱於選車頂部輸入並於登入遊戲時保存，主要登入按鈕移至頂部；本機房及正式主機使用玩家暱稱。保留既有 20 車及獨立升級配裝。新增新帳號瀏覽器 fixture 回歸（八車、跨頁暱稱、建立 S、登入可見及暱稱保存），正式發布與真實帳號/跨裝置重複登入尚待確認；大廳與聊天室顯示亦改用帳號暱稱；登入列固定於捲動容器頂部。資料庫函式更新已執行並核對定義，正式發布待驗。
## 現行開發進度（2026-12-07，台灣時間）

> **本區為接續開發的第一入口及最新進度摘要。** 下方歷史紀錄僅供追溯，不覆蓋本區。每次先讀 README 前 100 行；只針對當前任務查必要程式與證據，不重掃整個 Repo。

- **目標：** 在瀏覽器完整重製 2002 年《X坦克》，以現行 PRD、原作史料、實際遊戲操作及美術驗收為準；不是另做類似遊戲。使用者限制：不使用 Work 或 Codex 額度。
- **試玩：** https://hub-google.github.io/Xtank/ （遊客免登入可與 AI 對戰）。
- **最近完整發布成功版本：** `8234bf426bb2c8bf800c4cf2dea362ea151c1018`，[Run #47738507208](https://github.com/hub-google/Xtank/actions/runs/47738507208) PASS。最新 M1 版本 `c462740193198e7bf4886ad86248a4465053faac`，[Run #47741699825](https://github.com/hub-google/Xtank/actions/runs/47741699825) 待驗收。[M1 測試與交付報告](docs/M1_測試與交付報告_20261207.md)。
- **整案狀態：** 可玩、持續開發，尚未完整驗收。259/259 是 12/05 已記錄的單元測試數量，不是整體完成率；299 個完整功能案例尚未逐案簽核。美術候選截圖不等於原作人工簽核。
- **範圍限制：** 依既有使用者指示，正式公網常駐 WSS、TLS/DNS、跨網真人及正式八人房交付暫緩；不阻擋非公網開發。

| 工作群 | 現在做到哪裡 | 下一步 / 剩餘缺口 |
|---|---|---|
| G01 戰鬥及 NPC | 移動、瞄準、射擊、傷害、死亡重生、AI 尋路與補位；最新瀏覽器基礎流程成功 | 各車完整自然對局、長局、再戰、實際手感逐案驗收 |
| G02 模式及房間 | 人頭數、奪旗、FFA 相容；本機 AI 房、自由分隊、設定編輯與各席車型 | 逐項房間規則、重連、自然結算與多人非公網回歸 |
| G03 武器道具技能 | 25 武器、11 道具、5 技能、7+7 配裝已有程式；基礎實戰 CI 成功 | 逐件實際發射/使用、傷害、冷卻、動畫、圖示、音效 |
| G04 八車美術 | X/D/M/R/H/A/O/S 獨立 3D 造型、機庫與實戰共用模型；四方向候選截圖 | 逐車修正輪廓、材質與動態；原作同版多角度缺證，人工未簽核 |
| G05 五圖美術與實戰 | 五圖均已接入實戰；兩張新增圖已完成三模式自然結算及再戰（改動前版） | M1-03～06：原圖精確貼合、兩圖史料與美術精修、五圖完整對戰驗收 |
| G06 帳號及養成 | Supabase Auth、最多 20 台獨立車、升級與配裝已實作 | 真帳號登入/重設、永久資料、每車隔離、跨裝置驗收 |
| G07 商城及經濟 | 商城、背包、金幣、交易與結算 RPC 已有程式 | 真 DB 購買、扣款、入庫、權限、重試及帳務對帳 |
| G08 UI 與輸入 | 大廳、機庫、HUD、兩種玩家鏡頭、手機觸控、自訂角度 | 所有按鈕逐案驗收、實機 iOS/Android、跨瀏覽器、無障礙操作 |
| G09 社群及營運 | 好友、公會、聊天、任務、成就、賽季、活動及管理程式 | 以隔離帳號逐項驗證社交、獎勵、管理權限 |
| G10 效能與交付 | 自動發布成功；既有 LAN/權威伺服器及歷史壓測 | 現版長測、效能/資源釋放、安全與資料完整性；公網暫緩 |


- **地圖增量（12/07）：** [PR #89](https://github.com/hub-google/Xtank/pull/89) 已合併 `7c63c670ab2b4a36c4e368f192c1a04d1e29b022`，韓國京城與鐵路迷宮正式遊戲選單名稱移除候選字樣，新增韓式窗格屋瓦、鐵路道床枕木車廂細節，消除疊面閃爍，保留原碰撞與導航；新增兩項幾何測試，最新發布與測試待核對。五圖三模式自然結算與再戰：原 [Run](https://github.com/hub-google/Xtank/actions/runs/47741853262) 13組通過，其餘兩組 [補驗](https://github.com/hub-google/Xtank/actions/runs/47742579534) 均成功（改動前版本）；無需重跑不受影響的已驗項。原版兩圖完整布局仍未取得，史料不足不阻礙提供可玩地圖。DB 名稱遷移已入庫，尚未確認套用。參考：[2002新浪前瞻](https://games.sina.com.cn/newgames/0202/02288114.shtml)、[韓國歷史資料](https://www.gamechosun.co.kr/webzine/article/view.php?no=2924)。

- **景福宮與鐵路調車場重製（12/07，使用者授權自主布局）：** [PR #90](https://github.com/hub-google/Xtank/pull/90) 已合併 `c91a96677e2d5dd3e28e9e52b0b877f24dba8b61`。韓國京城依 [2001 年韓國新聞](https://biz.chosun.com/site/data/html_dir/2001/06/12/2001061270420.html?outputType=amp) 所提景福宮主題，以勤政殿中軸、光化門兩側門樓、宮牆、庭院為參考；鐵路迷宮沒有官方原圖，以機車頭、客車、箱型貨車、貨運車、站房及調車軌道自主設計。兩圖均為正式可玩的遊戲選項；不宣稱原版座標已復原。場內實體均使用同一權威盒碰撞，屋瓦／車輪為表面細節，真正斜屋頂模型只放場外，沒有新增不可碰撞的場內立體裝飾。對新布局獨立計算：22/22 障礙具合法對向接近點、0 個重疊障礙、兩圖各4個合法旗點；此為幾何預檢，非遊戲引擎或瀏覽器 PASS。新增地標與斜屋頂回歸；[本版發布 #47745423467](https://github.com/hub-google/Xtank/actions/runs/47745423467)：in_progress。前版 856/856 碰撞及15/15 自然對戰不能直接視為新布局驗收；下一步只補兩圖受影響的碰撞、導航、自然對戰與最新場景截圖，其他三圖不主動重跑。沒有使用 Work/Codex，沒有新增排程。

- **地圖開發優先（12/07，使用者指定先開發再測試）：** [PR #91](https://github.com/hub-google/Xtank/pull/91) 已合併 `1403b84dd20fb9af2086d570bcad390c45e56e5e`。宮殿、門樓、亭、站房、機車頭及客車由方盒頂改成實體階梯收窄屋頂；新增 `classic-map-volumes.js` 作為渲染與高空拋射碰撞共同來源，消除屋頂上方空氣牆，修正屋簷旁懸浮貼面；地面輪廓、導航、雷達、出生及直射阻擋不變。新增模型逐層尺寸、空白上空與實體、實際拋射炮彈回歸，保留原碰撞斷言。上一版 #47745423467 已確認單元、建置、基礎操作通過，但不等於本版通過。本版 [Run #47746269275](https://github.com/hub-google/Xtank/actions/runs/47746269275) success。仍待現版測試結果、場景截圖及既有三圖曲面碰撞精修，未聲稱整個M1已完成。原作相似度受史料限制；不主動重發已成功且不受影響的測試，不使用 Work/Codex。

- **既有三圖碰撞精修（12/07 13:05，台灣時間）：** [PR #92](https://github.com/hub-google/Xtank/pull/92) 已合併 `332e4478335b1c000f5c03f4c70ee38037061f80`。M1-C01 開發：檯燈、七個棋子、電容、鉛筆及晶片使用共用 `legacy-map-volumes.js`／`legacy-map-render.js` 實體輪廓；杯口保留開口、杯壁及液面高度，筆記本頁面填滿碰撞足跡，電阻外部引腳改為貼地印刷細節。原地面足跡、出生、導航、雷達及直射判定保留；高空拋射按實體輪廓阻擋。新增逐物件與杯口回歸。前版 [#47746269275](https://github.com/hub-google/Xtank/actions/runs/47746269275) 的單元、瀏覽器、五圖視覺及正式 Pages 發布工作均 success；此次修改後 [Run #47753732562](https://github.com/hub-google/Xtank/actions/runs/47753732562) in_progress，尚未核對最終結果。接續：僅修本版失敗及補未驗項，核對五圖最新視覺、碰撞與完整實戰，不把前版結果當成本版 PASS。既有三圖外觀因此有造型調整，需核對實際畫質；原版史料不足依自主設計。沒有新增排程，未使用 Work/Codex。

### 最近已合併工作

| 日期（台灣時間） | Commit | 修改 |
|---|---|---|
| 12/07 09:16 | [5c43d8a](https://github.com/hub-google/Xtank/commit/5c43d8adc93437eeebd6d21177bdb19a1573514e) | 戰鬥雷達保持正方形，最新發布成功 |
| 12/07 08:44 | [8c5abcc](https://github.com/hub-google/Xtank/commit/8c5abccf9e626373f62f13d2fb8e36b07e85f49c) | 換車保留機庫自訂視角，發布成功 |
| 12/05 22:32 | e67246e | 美術截圖矩陣共用瀏覽器文檔，發布成功 |
| 12/05 19:44 | e60f237 | 修改 AI 房設定不重置陣容；該次發布失敗，後續整體發布成功 |
| 12/05 19:12 | e44825e | 書桌文具細節；該次發布失敗，後續整體發布成功 |
| 12/05 15:36 | ec5c55f | 超窄橫屏觸控保留瞄準區 |
| 12/05 15:15 | 12c61f0 | D-TANK 連續斜面前裝甲 |

### 重要階段目標 M1：武器實戰品質與五張經典地圖（2026-12-07 使用者指定，P0）

目前畫質已獲使用者肯定；下一階段將武器實戰效果與地圖品質拉到最高水準，並新增使用者指定的原版經典地圖「韓國京城」、「鐵路迷宮」。保留已有畫質成果，不降低品質；依實戰測試合理調整武器與道具數值並保留對照證據。

| 階段項目 | 交付與驗收標準 | 狀態 |
|---|---|---|
| M1-01 全25種武器與11道具 | 以真實機制、傷害、效果及數值平衡為首要；逐件驗證彈道／尾跡、命中、爆炸、護盾／裝甲反應、音效及道具狀態；詳見 M1 首要工作 | 已有基礎效果，待全面精修與實戰驗收 |
| M1-02 戰鬥回饋與效能 | 近／遠距、兩視角、玩家／NPC、多車交火；避免遮蔽準星、全屏洗白、假命中、暴露隱形武器與效能下降 | 待深化 |
| M1-03 既有三圖 | 書桌、棋盤、電路板：材質、物件、光影、尺度、地標及戰場可讀性；碰撞、AI、出生與旗點同步驗收 | 共用立體碰撞輪廓已實作，最新回歸及視覺驗收待確認 |
| M1-04 韓國京城 | 查找原版畫面及布局，重建完整可選、可開房、可對戰地圖；場景、碰撞、導航、AI、出生、旗點、雷達、預覽 | 正式可玩地圖；以景福宮中軸自主布局，最新瀏覽器待驗 |
| M1-05 鐵路迷宮 | 查找原版畫面及布局，重建完整可選、可開房、可對戰地圖；場景、碰撞、導航、AI、出生、旗點、雷達、預覽 | 正式可玩地圖；鐵路調車場自主布局，最新瀏覽器待驗 |
| M1-06 五圖整合 | 五圖實際開局、對戰、自然結算、再戰；各模式、桌機／手機、出生安全與公平、效能；更新所有三圖硬編碼及測試 | 五圖選單/引擎/主要矩陣已接線，正式驗收待完成 |

#### M1 首要工作：全武器／道具的真實機制、實戰效果與平衡（使用者最新指示）

**功能正確優先於畫面。** 不只看發射事件或截圖：每種武器與道具都要用實際遊戲引擎、正常操作及真實對戰驗證。失敗即修正、重測、記錄，直到符合預期；DOT 接續時優先做此工作。使用者授權依實測調整武器與道具數值，不得任意改成原版數據或為了通過測試而降低標準。

| 驗收 ID | 機制與反例 | 初始狀態 |
|---|---|---|
| M1-W01 | 戰斧、魚叉、離子、蜂鳴等導彈：實際轉向及追蹤移動敵人，鎖定距離、轉彎速度、障礙遮擋、隱身、煙霧、目標死亡、落空；畫面彈道須與物理同步 | 四種導彈24項引擎測試通過，失鎖再捕捉已修；瀏覽器待驗 |
| M1-W02 | 雷射炮、骷髏雷射：超長距離瞬時直射，第一個建築物／障礙／存活坦克（包含隊友）即阻斷；隊友擋光束但不扣血、不穿透後方敵人；畫面終點須等於物理終點 | 已修正友軍穿透，雙雷射 8/8 引擎回歸；瀏覽器實戰待驗 |
| M1-W03 | 高射炮、化學彈、核彈、汽油彈等範圍武器：實際引爆條件、爆心、距離衰減、多目標、遮蔽與友軍免傷；弧線高度與命中、落點、範圍畫面一致 | 14種範圍武器衰減與友軍免傷、遮蔽及3D近炸，17/17新增引擎測試通過；瀏覽器與平衡待驗 |
| M1-W04 | 接觸地雷與隱形地雷：放置、武裝延遲、踩踏引爆、兩者可見性／雷達偵測差異、傷害、存活時間、數量限制；不可提前洩露隱形雷 | 兩種地雷8項物理機制測試通過；網路快照隔離與雷達已實作、3項引擎檢查通過；真實 LAN WebSocket 已加入且最新 Node 套件 PASS；瀏覽器待驗 |
| M1-C01 | **所有地圖真實碰撞（硬性門檻）**：場內所有看似實體的建築、牆、障礙必須有與模型相符的權威碰撞體，坦克與普通炮彈、導彈、雷射均不能穿透；擊中障礙立即在真實撞擊點（含高度）產生爆炸/撞擊特效，後方目標不能被直擊；拋射只可從實際高度飛越低障礙、撞到實體仍引爆。AI、導航、雷達及客戶端/伺服器共用地圖資料；僅場外背景與貼地非實體紋理可無碰撞，不准假建築或明顯空氣牆。逐一測既有三圖及韓國京城、鐵路迷宮新增地圖，核對實際模型與碰撞邊界、正常操作及截圖。 | 五圖45個障礙×坦克及18種非拋射武器＋高低牆，856/856 引擎檢查通過；既有模型貼合與五圖瀏覽器待驗 |
| M1-W05 | 其餘直射、連射、電漿、EMP、滾輪等全部武器：逐件核對實際彈道、速度、射程、撞擊、護盾/HP、冷卻、彈藥、空彈及武器個別規則 | 待逐件驗收 |
| M1-I01 | 全11道具：自己回血、加速、護盾、雷達、煙霧、團隊回血、大戰場、吸血鬼、彈藥翻倍、定身、減速；逐件測實際狀態/效果、持續時間、目標範圍、冷卻、庫存、重複使用與失敗不扣庫存 | 11/11 初始實效及14/14道具時長/庫存/冷卻回歸通過；瀏覽器待驗 |
| M1-B01 | 武器/道具平衡：記錄實測命中率、傷害與護盾分配、射速/DPS、擊毀時間(TTK)、彈藥效益、射程、範圍及追蹤優勢；道具測回復/增益/控制效益與冷卻；按多車、多距離、各圖、移動/靜止對照，調整不合理數值再實測 | 更新140組武器基線與11道具；1140組五圖數值對照，採用四項冷卻調整，拒絕高射II候選；移動拋射與自然競技平衡待深化 |
| M1-E01 | 全25武器、11道具各自有可追溯機制驗收及實際瀏覽器對戰證據，測試結果按 ID/數值/場景/版本記錄；完整回歸，不得拿僅有 fire 事件或單元測試當最終完成 | 未完成 |

數值決策以原版可信資料優先；缺原版資料時以本作實測平衡，標記為自主調校，記錄變更前後值及測試結果。不得只靠理論 DPS 決定追蹤、範圍或控制類強度。每次 README 記錄完成/失敗/待測的實際 ID，不虛報全數完成。

**史料查核（2026-12-07）：** [巴哈姆特 X坦克 ONLINE](https://acg.gamer.com.tw/acgDetail.php?s=3126) 記載近50種舞台組合；[韓文遊戲資料](https://seore.org/w/%EC%97%91%EC%8A%A4%ED%83%B1%ED%81%AC%20%EC%98%A8%EB%9D%BC%EC%9D%B8) 提到後續新增韓國主題地圖；[朝鮮日報 2001-06-12 同期報導](https://biz.chosun.com/site/data/html_dir/2001/06/12/2001061270420.html?outputType=amp) 明確指出原開發商於2001年5月初新增景福宮地圖（경복궁 맵）及首爾舞台（서울 스테이지）。這兩項是「韓國京城」的高價值查證線索，但台版名稱對應及實際布局仍未確認；「鐵路迷宮」尚未找到可核對的原版畫面。原韓國官網 xtankonline.com、x-tank.vizland.com，台灣官網 ha-game.com 為後續史料搜尋入口。優先查當年官網存檔、台韓遊戲新聞、玩家截圖與影片。不得把其他坦克遊戲或真實地圖當成原版證據；缺證部分若先製作，明示自主重建候選。

**階段完成條件：** 25 武器與 11 道具逐件機制實戰驗收、數值平衡及五圖可玩驗收均完成，保留 SHA、Run、實際截圖／錄影與測試結果；不得以模型、預覽或單元測試冒充完整交付。DOT 與其他開發代理皆須優先執行本里程碑並逐次更新本區。

**本輪進展（12/07）：** [PR #79](https://github.com/hub-google/Xtank/pull/79) 已合併 `8fe86a9fa34566f4519251f72614eb611b51a59d`；雷射炮及骷髏雷射修前 6/8、修後 8/8 實際引擎回歸（真實 Game.update：長距離、敵我坦克、箱形/圓形障礙、死車不阻擋）。正式 Node/瀏覽器 CI：[Run #47732997883](https://github.com/hub-google/Xtank/actions/runs/47732997883)（success）。未宣稱全部武器驗收完成。下一步：實際導彈追蹤、範圍及地雷回歸；全武器／道具數值基線與對照調校。

**M1-B01 首輪實測（12/07）：** [PR #80](https://github.com/hub-google/Xtank/pull/80) 已合併 `d60e0e0c41c153329e420a138ca3f8e288a58a8b`。[可重現腳本](scripts/m1-combat-balance.mjs)（`node scripts/m1-combat-balance.mjs`）及[完整 JSON 數據](docs/m1-combat-baseline-20261207.json)已入庫。實際引擎 140 組：25 種武器，四個距離（15/60/110/220）、移動目標直接及提前量瞄準、兩種地雷實際走入觸發；11 道具初始效果、扣庫存及冷卻拒絕重用全部通過。戰斧／魚叉在 60 單位移動對手命中 3/3、4/4，擊毀 7.5s、9.7s；雷射／骷髏雷射 3.5s、3.05s，220 單位仍可擊毀；高射炮 I/II/III 在 60 單位靜止目標需 11.45/12.1/11s。兩種地雷均約 .8s 後實際爆炸。此為空曠、等級零、X 對 X、固定瞄準策略的引擎基線，不是完整對戰平衡；現階段不能只因雷射快就決定削弱幅度。下一輪優先：雷射的實際遮蔽物地圖優勢及有限彈藥、導彈移動鎖定/失鎖、拋射提前量與落點（初始基線多個弧線武器以簡單提前量反而落空）、範圍多目標與衰減、地雷可見性與雷達、道具有效時長及多場景成本，實測候選數值後再採用。未調整任何數值，未完成瀏覽器逐件驗收；不要重做已取得的基線。

**M1-C01 進展（12/07）：** [PR #82](https://github.com/hub-google/Xtank/pull/82) 合併 `21120eba57c22e12d8918dd2b3b341bea0d765c3`。使用真實三圖全部23個權威障礙（書桌9、棋盤7、電路板7），每個測坦克正常移動及18種非拋射武器（含2種雷射），另測拋射低牆可飛越、高牆撞擊終止，合計438/438實際引擎檢查通過。[回歸測試](test/m1-map-physical-impact.test.js)已加入 Node 套件。爆炸事件新增實際 y 高度及原因，畫面爆心、碎片及煙霧使用撞擊高度，不再一律出現在地面；舊版缺少高度及原因，不代表369項穿牆。正式發布：[Run #47734521852](https://github.com/hub-google/Xtank/actions/runs/47734521852)（success）。剩餘：真實模型與權威碰撞體貼合（尤其燈、棋子、晶片的保守包圍體）、撞擊畫面與音效瀏覽器驗收、全部拋射與遮蔽傷害、兩張新圖採同一碰撞契約。本輪未更動戰鬥數值或現有地圖布局。

**M1-W03 進展（12/07）：** [PR #83](https://github.com/hub-google/Xtank/pull/83) 合併 `54cdeeb25812163e230e707aa67be8194259c72f`。修正高空撞擊仍用水平距離扣地面坦克血量、核彈僅因水平接近就提前引爆的兩項真實缺陷。範圍傷害、近炸引信改用含高度的實際距離（地面車體高度1.5）。[新增17項](test/m1-blast-3d.test.js)修前15/17、修後17/17；原有456項引擎回歸（含1600車型×武器組合、雙雷射、438地圖碰撞）全部通過。14種範圍武器距離衰減、多目標及友軍免傷、障礙遮蔽已測。未修改原有傷害/射速/範圍常數。發布驗收：[Run #47735726072](https://github.com/hub-google/Xtank/actions/runs/47735726072)（success）。下一輪重測核彈/拋射平衡基線（歷史140組保留原版本）；補齊導彈失鎖、兩種地雷的觸發/壽命/可見性與實際瀏覽器效果，並繼續五圖及數值工作。

**M1-W01/W04 進展（12/07）：** [PR #84](https://github.com/hub-google/Xtank/pull/84) 已合併 `03cc40cb81372d7d05a0f3a99d95a2c8fd53f6d1`。[新增32項測試](test/m1-homing-mine-contact.test.js)實際 Game.update 修前9/32、修後32/32，相關473項回歸全過。四種導彈24項：追蹤移動敵人且實際扣血、限制轉向速度、隱形/煙霧/死亡/超距失鎖再捕捉、建築遮擋與撞擊終止。兩種地雷8項：改為實際旋轉車體接觸引爆（原本過大的圓形觸發區會提前爆炸），武裝延遲、友軍免傷、15秒壽命、每車最多3枚、車主死亡5秒後清除及彈藥扣除。再捕捉策略是原版缺證下的自主調校（有效鎖定保持、離子彈仍選最近敵人）；未改武器基礎數值。發布：[Run #47736977116](https://github.com/hub-google/Xtank/actions/runs/47736977116)（failure；兩項舊地雷場景，#86已修正並通過最新Node回歸）。下一輪：隱形地雷的伺服器快照防洩漏（已確認 host 目前將全部 projectiles 廣播，前端僅隱藏模型）、雷達偵測規格與瀏覽器驗收、重建更新後的平衡基線、多場景數值調校及地圖工作。

**M1-W04 隱形地雷可見性（12/07）：** [PR #85](https://github.com/hub-google/Xtank/pull/85) 合併 `00c8db9acda8f59f72a67792d8cb782c5fb832f7`。共用規則過濾敵方/觀戰快照中的隱形雷及放置事件，包含重連完成快照；引爆事件仍正常顯示。敵方需啟用雷達道具或 A 車雷達能力且在60單位內才偵測，原版缺證下的自主設計；自己/隊友可見。3/3實際引擎快照測試通過，另加入真實 LAN WebSocket 測試（待 CI）。發布：[Run #47737473804](https://github.com/hub-google/Xtank/actions/runs/47737473804)（failure；同上，#86已修正）。剩餘完整實戰驗收與數值調校；公網多人交付範圍不變。

**M1-04/05/06 五圖進展（12/07）：** [PR #86](https://github.com/hub-google/Xtank/pull/86) 合併 `8234bf426bb2c8bf800c4cf2dea362ea151c1018`。韓國京城10個、鐵路迷宮12個實體障礙，五圖共45個；[布局](src/classic-maps.js)作為唯一權威資料，模型三個實體層填滿同一障礙盒，細節採批次平面/貼地裝飾，外部背景不進入場內。新增4項布局/出生/旗點/路線檢查、856項物理碰撞及1項比例檢查實際引擎皆通過。接入大廳/房間編輯/五圖瀏覽器及截圖矩陣。注意：原版缺證故兩圖為自主復刻候選，不是原圖還原簽核。[DB map_defs migration](supabase/migrations/20261207024500_xtank_classic_map_candidates.sql)已套用且 SELECT 確認五圖 enabled；登入結算需另驗證。Run #47737473804的單元測試761/763，兩項舊地雷測試車主未離開地雷造成坦克碰撞推離；本 PR 改為車主離開後真實踩踏，保留扣血斷言，後續五圖版本完整 Node 套件與建置均 PASS。五圖發布：[Run #47738507208](https://github.com/hub-google/Xtank/actions/runs/47738507208)（success）；Three 幾何測試已納入成功的 Node 套件；五圖真實瀏覽器全流程未簽核。下一輪優先確認CI，修復任何失敗，再做完整武器道具數值與效果實測。

**M1-B01/I01 進展（12/07）：** [PR #87](https://github.com/hub-google/Xtank/pull/87) 已合併 `12f986cab564fa48a000b32ba0ee71e7eda40453`。五圖、三種對手、三距離、移動及靜止，共1140組原值/候選對照；採用雷射冷卻1.15→1.55、骷髏1.5→2.1、高射I 1.35→1.2、高射III 2.5→2.1秒，拒絕高射II 1.65秒候選（維持1.9）。DB四列已更新並查回。團隊回血精確5秒30HP，14/14道具回歸及61項相關回歸PASS。更新25武器140組與11道具基線；四種拋射武器在移動提前量案例零命中、核彈及高射III有未擊毀案例，仍需修正預判/彈道及實戰驗收，不宣告全數完成。完整逐件數據、已知缺陷、驗收門檻與可重現證據見 [M1 測試與交付報告](docs/M1_測試與交付報告_20261207.md)。最新 [Run #47739876471](https://github.com/hub-google/Xtank/actions/runs/47739876471) 單元、建置、瀏覽器啟動操作PASS，武器道具/NPC與五圖、視覺、Pages 尚未全綠。下一步先讀報告第6節與同版本CI，修正拋射移動目標及既有曲面碰撞貼合，逐件真瀏覽器驗收、完整自然對局與再戰，不重做已取得的數值基線。

**M1-W03 拋射修正及增量驗收（12/07）：** [PR #88](https://github.com/hub-google/Xtank/pull/88) 合併 `c462740193198e7bf4886ad86248a4465053faac`。修正手動提前瞄準時落點錯誤地選擇最大射程；發射後保持固定彈道，煙霧/隱形目標不參與距離選擇。新增25項實際引擎測試由5/25→25/25，877項直接相關回歸通過。相同140組對照中化學彈、滾輪、硝基甲烷彈由零命中提升5/7，核彈1/3→3/3；汽油彈固定速度目標測試通過但快速變向仍0/9，待判斷是否需調校。完整[測試原始數據](docs/m1-artillery-lead-20261207.json)。五圖版 [Run #47738507208](https://github.com/hub-google/Xtank/actions/runs/47738507208) 已完整發布成功；本次更新 [Run #47741699825](https://github.com/hub-google/Xtank/actions/runs/47741699825) 待驗收。依使用者最新指示，**已通過且未受後續變更影響的項目不得重跑；只補缺失、失敗及受本次修改影響的必要回歸**。已建立隔離的一次性 QA 分支，只跑尚未簽核的5圖×3模式自然結算及再戰，[Run #47741853262](https://github.com/hub-google/Xtank/actions/runs/47741853262)（failure）；不另跑已驗收的基本開房/移動/射擊矩陣、不新增排程。完整交付仍須逐件瀏覽器武器/道具效果、既有三圖精確碰撞貼合、美術史料及未簽核項目；不得虛報完成。

**M1 增量驗收（12/07）：** 依使用者指示只補未完成項目。汽油彈單獨做多圖、三車型、三距離/四相位的受控對照，以及不同距離與轉向週期的120組獨立驗證。原速55/冷卻2.4秒：主組移動擊毀105/180，獨立95/120，平均傷害169.13；候選55/2.2：主組165/180，獨立90/120、155.63；候選60/2.2：主組180/180，獨立90/120、166.25。兩候選皆在獨立驗證退步，**拒絕改值**，保留汽油彈慢速拋射特性，快速變向失誤不直接等同程式BUG。三種設定合計1035組比較（每組45靜止+180主組移動+120獨立）；另有1575組初篩（7設定×225），兩輪部分情境重疊，不累加成完成率。尚未保存完整逐筆原始資料，本段保留實測摘要。已新增隔離分支的[24武器實際瀏覽器命中測試](https://github.com/hub-google/Xtank/blob/qa/m1-browser-impacts-20261207/scripts/web-m1-remaining-impacts.cjs)（電漿已有命中證據，不重跑），真實本機LAN權威伺服器、正常瀏覽器鍵鼠輸入、對方普通WS移動命令；檢查實際HP/盾扣除、彈量及可見命中渲染，保存逐件結果與PNG。[Run #47742431361](https://github.com/hub-google/Xtank/actions/runs/47742431361)（in_progress）；腳本已建立不等於PASS。原本15組自然結算及再戰 [#47741853262](https://github.com/hub-google/Xtank/actions/runs/47741853262) 目前 13通過/2失敗/0未完，不重發。未新增常態排程、未變更遊戲或DB數值。下一步取得上述兩批結果後只修失敗，再補仍未驗收的曲面模型碰撞、音效與道具實效差額、原圖史料。完整交付尚未簽核。

**自然對局失敗補驗：** 15組中13組成功；[電路板TDM](https://github.com/hub-google/Xtank/actions/runs/47741853262/job/146374610422)、[書桌FLAG_HOLD](https://github.com/hub-google/Xtank/actions/runs/47741853262/job/146374610473)皆因 Chromium 擷取畫面30秒超時，不是已證實的結算機制錯誤。僅這兩組採用既有截圖同步工具、停用GPU compositor、60秒截圖上限，保持遊戲時鐘及所有結算/再戰斷言；[補驗 #47742579534](https://github.com/hub-google/Xtank/actions/runs/47742579534)（in_progress）。13組成功結果不重跑。

### 接續順序（依使用者最新指定里程碑）

1. P0：優先交付 M1：先處理 M1-W01～05、M1-C01、M1-I01、M1-B01、M1-E01 的真實效果與數值平衡，畫面同步優化；既有三圖優化、韓國京城及鐵路迷宮重建並行。
2. P0：依原作精修八車，逐件驗證 11 道具、5 技能及完整戰鬥功能；原作缺證不得寫成完全還原。
3. P1：大廳／機庫／商城／HUD／手機 UI、全部按鈕及完整玩家流程；真帳號、養成、商城、社群。
4. P2：完整自然對局、跨瀏覽器與真機、效能長測、安全與持久化。公網暫緩依使用者指示。

### 接續與更新規則

- **DOT 與所有開發代理共用指引：** [AGENTS.md](AGENTS.md)。DOT 接手時同樣先讀本區，並於每次實際開發與驗收後更新本區；不另維護互相矛盾的進度摘要。
- 已通過且未受修改影響的驗收不重跑；只執行未完成、失敗或受改動影響的必要回歸，沿用原始證據連結。
- 每次開發前先讀本區，確認最新 main HEAD、與當前工作有關的未合併 PR、同版本 Actions；僅在證據需要時查原始碼、日誌或詳細文件。不要重新盤點已確認的歷史成果。
- 每次功能提交／合併及得到驗收結論後，**同步更新本區**：日期、遊戲 commit、Run 連結、實際改動、通過/失敗/未測/阻斷狀態、下一個具體任務。文件更新本身不算遊戲功能完成。若 CI 尚未完結，標「待驗收」，取得結論再更新。
- 保留原驗收門檻；不以程式存在、mock、單元測試、候選截圖或舊版本 PASS 冒充完整驗收。開發隔離分支，合併前避免與其他對話的開發衝突；過時 PR 不直接盲合。
- 詳細資料：[完整 PRD](docs/24_完整遊戲PRD.md) · [網頁驗收標準](docs/33_網頁版完整驗收標準.md) · [原作清冊](docs/34_原作參考清冊與復刻差異.md) · [299 項測試計畫](docs/36_20261201_XTANK_全功能測試計畫書.md) · [功能缺口](docs/37_先開發後驗收_功能凍結清單.md) · [12/04 規格與操作驗收](docs/38_20261204_規格與操作驗收.md) · [詳細接續清冊](docs/superpowers/plans/2026-12-02-xtank-acceptance-ledger.md)。

<!-- XTANK_PROGRESS_END -->

---

# 歷史紀錄（以下均為舊版本，不代表目前狀態）

## 2026-10-29｜原生 EXE + 真 WebSocket 玩家多人驗收：PASS

[實際 Windows EXE 與權威 LAN 伺服器 Run #40824186184](https://github.com/hub-google/Xtank/actions/runs/40824186184)｜[有截圖及 results.json 的 Artifact](https://github.com/hub-google/Xtank/actions/runs/40824186184/artifacts/12876380058)｜[最新證據及未完成範圍](docs/32_20261029_自動驗收與正式部署狀態.md)

**已成功實測**：真正的 Windows portable EXE 啟動、實際按下「開啟 LAN 伺服器」、真實建房、第二名 WebSocket 玩家加入、權威 8 坦克狀態同步、實際玩家移動，以及斷線後恢復同一席位。另有 8 人／30 分鐘／144,000 snapshots／0 錯誤／0 斷線的伺服器長測 PASS。已將新測試加入現有手動 Windows QA 工作流程。**尚未通過的獨立工作**：兩個同時渲染的 Windows EXE 在同一低 GPU runner 完成完整多人流程、正式跨網路 WSS 及真實 Supabase 金幣/XP 寫入。保留這些門檻，不宣稱已正式上線。

## 2026-10-29｜GitHub Actions 最終逐項驗收（正式部署尚未完成）

[完整逐項證據、失敗原因、修正 commits 與正式部署缺口](docs/32_20261029_自動驗收與正式部署狀態.md)｜[原始 Run #40809984040](https://github.com/hub-google/Xtank/actions/runs/40809984040)｜[8 人跨回合成功回歸 #40811018490](https://github.com/hub-google/Xtank/actions/runs/40811018490)

**已證實 PASS**：62/62 Node、3/3 模擬 Supabase、8 條真 WebSocket 連線 90 秒（7,200 snapshots）、Docker 健康檢查、75 秒 13 回合啟動／12 次自然跨回合（6,048 snapshots）、正常時間 30 分鐘 4 回合啟動／3 次跨回合（144,000 snapshots，0 斷線、0 錯誤）。**仍 FAIL**：原始 Run 的雙 Windows 原生 EXE GUI 工作（`#hostServerButton` 點擊逾時，`results.json` 為 1 FAIL、93 BLOCKED），以及原始 30 分鐘測試（只跑 485 秒，QA 回大廳流程問題）；後者已由新 Run 成功回歸。

**本輪 main 修正**：[f2d422e](https://github.com/hub-google/Xtank/commit/f2d422e9a1169e242c16cc44863201be5771a2e1)、[3ec384a](https://github.com/hub-google/Xtank/commit/3ec384a121d3c9a44e6ffe6bfe03290207bf53b0) 修正雙 EXE GUI 測試的真實視窗置前與可見按鈕點擊；[精準 Windows EXE 重測 #40815502134](https://github.com/hub-google/Xtank/actions/runs/40815502134) 仍在執行，**不可預先宣稱 PASS**。本地 mock DB 不是真 Supabase；Docker 啟動不等於公網 24 小時 WSS。正式 Render/GCP 主機帳號、可能費用授權、TLS、持久化磁碟及兩台跨網 EXE 真 DB E2E 仍待完成。

## 2026-10-28｜Windows EXE 打包及 GUI 驗收

[查看實際 GitHub Actions 結果](https://github.com/hub-google/Xtank/actions/runs/40638323009) ｜ [下載可攜式 Windows EXE Artifact](https://github.com/hub-google/Xtank/actions/runs/40638323009/artifacts/12794407679) ｜ [完整測試狀態與限制](docs/31_20261028_Windows_EXE_驗收紀錄.md)。已取得 **62/62 單元整合 PASS、Docker PASS、72/72 Windows 原生 EXE 戰鬥矩陣 PASS**。一般介面與延伸多人 GUI 工作尚無最終結論，不可視為整體全部驗收通過。


## 2026-10-28｜已確認 BUG 靜態盤點及修復（8 項）

本輪以 GitHub `main` 實際程式做跨模組核對，**只列有直接程式證據的問題**，詳細案例、根因與每項 commit 見 [30｜實際 BUG 盤點與修復](docs/30_20261028_實際BUG盤點與修復.md)。

**實際修復 8 項**：純觀戰房管理員停權失效、切換新房間後仍攜帶舊重連憑證、觀戰錯誤要求持有本地所選坦克、暫時資料庫故障清除登入憑證、同帳號通過非同步密碼驗證後可重複占正式席位、商店模糊付款結果重試可能產生第二訂單、死亡重生後每命道具次數未恢復、已結束賽事重連缺最後快照／入帳狀態。

**狀態：八項已提交主線，未執行測試／EXE 打包，不宣稱零 BUG。** 未將未使用的限量庫存功能、私人 RLS 規則或其他共用 Supabase 應用的安全顧問警示誤列為本專案已發生缺陷。


## 2026-10-28｜PRD 逐項功能完成度（最新狀態入口）


### 2026-10-28｜本輪依 PRD 修正（不擴增功能）

- PRD §6：正式房間分為 **經典成長房**（套用已驗證的成長屬性）及 **標準競技房**（不套用成長屬性）；同伺服器快速配對依房型隔離，競技賽季積分只計標準房。此為現有賽季排行榜的規則分流，不是跨伺服器 MMR 配對。
- PRD §1.1：正式結算結果保存房型 `room_rule_class` 及程式 `build_version`，既有歷史戰績不改寫。
- PRD S11：開局前驗證並一次完成全部玩家的坦克位置與狀態，再發布 START；預留失敗仍遵循原退款流程。
- PRD S02：修正匿名帳號權杖更新時遺失登入者資訊／尚待升級狀態；Auth 平台尚需啟用匿名登入與手動身份連結。
- PRD S09：房間列表與大廳顯示部署端 `XTANK_SERVER_REGION`（Render Singapore、Docker 自訂），未指定時明示「區域未設定」，不宣稱已有多區主機。
- PRD S06：資料庫已檢核持有權與配裝欄位，但設計文件沒有確定的重量數值／總上限，**不得自行編造數值；需規則定義**。六種道具之外的第七欄仍保留。
- 本輪 Supabase migration：`20261028_xtank_prd_only_standard_rooms_ranked.sql` 已套用既有 Game 資料庫。
- **尚未交付的外部項目**：真正部署持續運作的公網 WSS 主機、正式網域與 TLS；Auth 匿名登入／身份連結開關未確認。**依使用者要求本輪沒有打包、執行測試或觸發 EXE workflow**。上列均標示為「程式已提交，未驗收」。

**現行唯一的需求狀態**：[docs/24_完整遊戲PRD.md 的 §3「S01～S18 現行實作狀態」](docs/24_完整遊戲PRD.md#3-玩家端畫面與操作流程uiux-契約)。下方既有逐日進度是修改歷史，不可用來覆蓋現行 S01～S18。

**本次已提交的功能程式**：房間名稱／房主修改模式地圖／延遲 RTT；戰後助攻、傷害、旗分與資料庫確認的 XP／金幣收據；帳務交易與物品流水、正式歷史戰績；戰前 5 秒倒數、賽事 seed／ruleset 與每局重新讀取完整武器／升級／裝備道具；管理員維護模式／金幣 XP 道具補償（限權、限量、稽核與冪等）；真實碰撞地圖俯視預覽、戰鬥 HUD 延遲、WebGL 錯誤提示與動態版本；匿名遊客創建與升級正式帳號前端流程。

**已實際套用的 Supabase migration**：
- `20261028_xtank_prd_player_history_and_receipts.sql`
- `20261028_xtank_prd_service_maintenance.sql`
- `20261028_xtank_prd_authoritative_round_loadout.sql`
- `20261028_xtank_prd_admin_compensation.sql`
- `20261028_xtank_prd_admin_item_compensation.sql`
- `20261028_xtank_prd_admin_ruleset_status.sql`

**與遊戲程式分開的外部條件**：
1. 24 小時公網 WSS 主機／TLS 網域／正式服務端私密變數尚未實際配置；不能宣稱正式上線。
2. 匿名帳號與永久帳號連結需要 Supabase Auth 專案啟用匿名登入、手動身份連結及信箱驗證；前端已接入口，但未確認開關已啟用。
3. 使用者明確要求先不執行測試或 EXE 打包，因此本次所有新提交均屬**程式已實作、尚未驗收**。

**嚴格不列入本輪**：跨伺服器 MMR 配對、預組隊伍、賽後重播、完整原版素材復刻或自行發明第 7 種道具；這些不是未完成的既定開發需求。

---


## 2026-10-28｜接續功能開發（未執行打包或測試）

依使用者指示，繼續修改 X-TANK 原始碼與既有 Game Supabase；沒有手動啟動 GitHub Actions，也沒有執行 Windows EXE 打包／GUI 測試。

| 功能 | 本次新增的實際實作 |
| --- | --- |
| 管理員停權立即生效 | 新增服務身分專用 `xtank_official_online_moderation`，官方 WSS 每 15 秒查詢連線中玩家與觀戰者；帳號停權會中斷現有連線。也同步全域禁言狀態。 |
| 全域禁言涵蓋其他聊天入口 | 更新 `xtank_community_api`，將禁言套用在好友私訊、寄送玩家郵件與公會發言；讀取訊息、申訴和檢舉不受影響。 |
| 連續對戰道具庫存正確性 | 新增限後端的 `xtank_official_item_snapshot`，每次正式開局前重新查已選坦克的裝備道具與當前庫存，然後再原子預留，避免上一場消耗後沿用過期數量。 |
| 當機／異常對局處理 | 伺服器停止時取消未完成場次並嘗試原子退還預留道具；若戰鬥引擎報錯，廣播 `ROUND_ABORTED` 並返回可重新準備的房間，釋放庫存或由逾期回收追蹤。 |
| 停機排程安全 | 關閉期間停止新的預留批次，等待目前進行中的預留操作，並行處理多個對局的庫存退還；正式結算成功或有待補送賽果的場次不會當成中斷場次直接退款。 |

新增 migration：
- `supabase/migrations/20261028_xtank_official_live_moderation.sql`
- `supabase/migrations/20261028_xtank_official_refreshed_item_snapshot.sql`
- `supabase/migrations/20261028_xtank_community_global_chat_mute.sql`

**仍未完成：** 真正連到外部持續運作的主機／TLS 公網 WSS。現有 Docker + Caddy 程式不會自行租用或建立主機。且本次按要求未驗收，不能宣稱功能已實機通過。

---

## 2026-10-28 只做功能開發（不自動打包／測試）

依使用者指示，`.github/workflows/windows-exe.yml` 已移除 push 自動觸發，保留 `workflow_dispatch` **手動啟動**。本輪未啟動任何新 EXE 打包或測試。

| 需要的功能 | 已提交的程式／資料庫 | 目前仍需外部條件 |
| --- | --- | --- |
| 消耗品預留及意外中斷處理 | 官方 WSS 在開局前原子預留裝備道具，賽果入 DB 交易結算、返還未用數量。新增 `xtank_recover_abandoned_items`：72 小時以上未結算的預留可自動回收，避免與持久化待送賽果衝突；每小時自動維護及稽核記錄。 | 尚未做使用者要求暫停的驗收。極端主機／磁碟同時失效不能當成已證明可完全恢復。 |
| 進階聊天室與營運 | 房間聊天、慢速模式、房主禁言／踢人；新增**戰鬥中聊天室**。新 `chat_restrictions`、`xtank_chat_restriction`、`xtank_admin_chat_api` 支援跨房持久禁言及管理員後台／紀錄。營運後台可新增、修改未上架活動，控制商城上下架、編輯已下架商品及檢視稽核。 | 正式長期營運驗收尚未執行。 |
| 單一公網 WSS 24 小時 | `server/main.cjs` 啟停保護；權威對戰／健康檢查；`Dockerfile`、`render.yaml`；新增 `compose.public-wss.yml`＋`Caddyfile.xtank`（Docker 自動重啟、WSS TLS、證書持久化、結算持久化）；可透過 `VITE_XTANK_PUBLIC_WSS_URL` 在玩家端預設官方網址。 | **未實際上線**。缺可操作的常駐公網主機、真實域名及 TLS DNS 設定；提交配置不能代替部署。 |

`supabase/migrations/20261028_xtank_abandoned_escrow_recovery.sql`、`20261028_xtank_persistent_chat_moderation.sql`、`20261028_xtank_liveops_content_editor.sql` 已隨程式提交，並已套用既有 Game Supabase。

---

## 2026-10-28 使用者確認的開發範圍

**不再開發：跨伺服器 MMR 排位配對、玩家預組隊伍及配對票券、永久／賽後重播，以及「完整還原原版所有內容」這個目標。** 已將這些本輪擴增的前後端程式與介面移除，撤銷專用資料庫 RPC。先前新增的原創音效／特效作為現有遊戲品質改良保留。歷史研究文件仍可作為參考，不代表有原版素材復刻承諾。

| 保留項目 | 用途 | 現況 |
| --- | --- | --- |
| 消耗品併發保護 | 正式線上開局前由後端預留已裝備道具，避免兩場同時使用同一份庫存；結算時退還沒有使用的數量 | 遊戲伺服器與 Supabase escrow RPC 已實作；仍待異常故障恢復與跨網真人驗收 |
| 公網 WSS 常駐 | 讓不同網路的 Windows 玩家連上同一個加密 WebSocket 遊戲伺服器，不須依賴某個玩家開著本機房主 | Docker/Render/Compose 部署程式已存在；目前**沒有**已驗證的公開常駐站點，仍需外部託管主機／憑證 |
| 聊天及營運管理 | 房主可禁言、踢人、調整慢速聊天；管理員可處理檢舉與停權、啟停活動及商城商品 | 已有房間管理協定、管理員 API 和前端，尚未做全部營運場景驗收 |
| 保留現有多人房 | 公開與密碼房、同伺服器快速加入、準備與隊伍選擇 | 不依賴跨伺服器 MMR。即時唯讀觀戰保持可用 |

### 本次移除的實際程式
- `server/host.cjs`：取消跨節點配對代理、配對票券資格驗證、回放蒐集與回放訊息協定。
- `server/official.cjs`、`src/community.js`、`src/game.js`、`index.html`：取消全球排位配對／組隊入口及戰後重播 UI。
- Supabase：撤銷 `xtank_party_queue_api`、`xtank_matchmaker_host`、`xtank_match_ticket_status` 的實際函式，新增撤回 migration；確認這些舊版表格均為 0 筆後，亦已刪除 `xtank.parties`、`xtank.party_members`、`xtank.matchmaking_tickets` 和 `xtank.replay_files`，並保留可重現的回退 migration。
- 官方遊戲的 Auth、金幣／XP 結算、消耗品預留、聊天與營運管理程式均保留。

---

## 最新開發盤點（2026-10-28；以 main 原始碼為準）

**定位：0.2.2 開發中，並非正式營運版本。** 本節是現行狀態；下方 2026-10-22～10-28 的記錄屬當時的開發／QA 歷史，不應覆蓋此處。依使用者本輪指示，本次以「功能盤點及程式碼開發」為主，不把重新執行 Windows EXE 測試當成工作項目。

### 已經有實際實作的功能

| 系統 | 功能現況 |
| --- | --- |
| 遊戲核心 | 8 車、3 地圖、FFA／TDM／持旗、7 種武器、6 種消耗道具、AI、五視角、音效、自訂鍵位、畫質與高對比，及可旋轉的 3D 機庫預覽 |
| 連線對戰 | WebSocket 權威伺服器、LAN／官方模式、公開／密碼房、房間列表、快速加入、READY、隊伍選擇、房內聊天、30 秒重連 |
| 永久帳號 | Supabase Auth、機庫、武器／道具購買、已持有物品驗證、配裝、升級、正式結算 outbox、金幣與 XP；非官方 LAN 不發獎 |
| 社群與營運 | 好友與黑名單（封鎖／解除封鎖）、私訊、公會及會員管理、永久信件／通知、玩家檢舉、管理員停權、任務、成就、限時活動、賽季排行／獎勵 |
| 部署資產 | Dockerfile、Render/Compose 部署配置、GitHub Actions Windows EXE 建置與 GUI QA、8 人 WebSocket 壓測腳本 |

### 本輪新增的實際程式

1. **跨裝置快捷鍵同步**：新增 `public.xtank_save_keybindings(jsonb)`，先核對登入身分、21 個動作名稱／按鍵合法性／重複鍵，再更新當前玩家的 `xtank.player_settings.keybindings`。 migration：[`20261028_xtank_player_keybindings_cloud_sync.sql`](supabase/migrations/20261028_xtank_player_keybindings_cloud_sync.sql)，已部署至既有 Game Supabase。
2. **帳號設定同步**：`src/account.js` 登入及重整 Dashboard 時會將雲端鍵位／畫質送給遊戲；`src/game.js` 套用設定並將新的鍵位、畫質保存到玩家帳號。玩家設定表單新增雲端畫質選項；遊客仍可在本機設定。
3. **配裝全套管理**：已存配裝可「載入編輯」武器和 F1–F6 道具；新 `xtank_manage_loadout` 支援切換使用中配置和刪除，刪除選用中配置時選擇後備方案，所有操作驗證身分與擁有權。資料庫 migration：[`20261028_xtank_manage_loadout.sql`](supabase/migrations/20261028_xtank_manage_loadout.sql)。
4. **玩家搜尋及黑名單管理**：現在可以按玩家暱稱搜尋（最多 10 人，僅公開暱稱及玩家 ID）並直接發送好友邀請，不必先知道 UUID；玩家中心亦可封鎖好友／邀請人，及在黑名單檢視、解除封鎖。所有 RPC 限定認證玩家。 migration：[`20261028_xtank_friend_unblock_api.sql`](supabase/migrations/20261028_xtank_friend_unblock_api.sql)、[`20261028_xtank_find_players_by_name.sql`](supabase/migrations/20261028_xtank_find_players_by_name.sql)。
5. **8 車互動式 3D 機庫**：新增 `src/garage-preview.js`，單一 WebGL 預覽畫布、旋轉拖曳、依車種數值呈現不同尺寸及色彩，離開機庫即釋放 GPU 資源；與主畫面選用坦克同步。此為自製造型而非原版素材。
6. **登入／登出完整性**：首次登入雲端鍵位為空時，將遊客本機鍵位同步至帳號；登出時呼叫 Supabase Auth 本機 session 撤銷 API，再刪本機憑證。網路撤銷失敗會明確提示。

### 仍待程式開發或正式環境接入

| 優先 | 開發缺口 | 目前界線 |
| --- | --- | --- |
| P0 | 真正長駐公網 WSS/TLS | 僅有可部署後端與配置，**尚無已設立的長駐公開端點**。需要可管理的持續運行主機、持久化磁碟和正式網域／憑證。 |
| P0 | 正式跨網路服務閉環 | 權威戰鬥＋DB 結算分別有程式；不同公網的兩台正式玩家 EXE 在同一公開站點從登入一路到重開同步，尚未建立完整交付流程／證據。 |
| P0 | 消耗品跨場次預留 | 官方伺服器已實作開局預留與結算退還；仍需正式環境故障復原驗收。 |
| P1 | 觀戰與聊天室／營運管理 | 保留即時觀戰，已實作房主禁言與踢人及營運活動管理；不提供錄影重播。 |

**與開發分開的驗收項目**：先前有 72/72 車型×模式×地圖原生 Windows GUI PASS 的歷史執行，*不等於*上述正式跨網閉環已通過。最新修改尚未做新的 EXE 實機驗收；30 分鐘長時間 8 人壓測也尚缺。依此次指示先不以測試作為完成判斷。詳細資料另見 [開發進度／未完成清單](docs/28_實際開發進度與未完成清單.md)、[產品 PRD](docs/24_完整遊戲PRD.md)、[公網 WSS 部署](docs/29_官方WSS部署與營運.md)。

---


這個 repository 整理約 2000–2002 年 VisualLand《X-TANK ONLINE》的玩法、坦克、武器、地圖、模式與版本資料，目標是讓**完全沒玩過的人也能從零理解這款遊戲怎麼玩**。

> 資料原則：能由當年新聞、保存站或版本資料直接確認的內容，標示為「可確認」；依已知規則整理出的現代化定位、推薦打法與教學，屬於「理解／策略整理」，不是當年官方原文。

## 從哪裡開始？

第一次接觸建議依序閱讀：

1. [新手入門](docs/00_新手入門.md) — 先用 5 分鐘知道一場遊戲在做什麼
2. [核心玩法與操作](docs/01_核心玩法與操作.md) — 移動、瞄準、射擊、換武器與使用道具
3. [坦克類別](docs/02_坦克類別.md) — 原始八種坦克的差異與適合玩家
4. [武器與裝備](docs/03_武器與裝備.md) — 已知武器類型、快捷欄與裝備概念
5. [地圖與場景](docs/04_地圖與場景.md) — 可確認的場景主題、版本地圖集合與資料限制
6. [遊戲模式](docs/05_遊戲模式.md) — Deathmatch、Team Death Match、Capture the Flag
7. [成長與經濟](docs/06_成長與經濟.md) — 經驗、金錢、升級與五項能力
8. [戰鬥策略與搭配](docs/07_戰鬥策略與搭配.md) — 用已知機制推導的新手打法
9. [版本歷史與資料來源](docs/08_版本歷史與資料來源.md) — 版本時間線、可信度與研究邊界
10. [名詞表與 FAQ](docs/09_名詞表與FAQ.md) — 快速查詢與常見問題

## 一句話理解 X-TANK

X-TANK 是一款最多 8 人同場的 3D 第三人稱即時坦克射擊遊戲。玩家選擇性能不同的坦克、購買武器與道具後進入房間戰鬥，透過勝利獲得經驗與金錢，再強化坦克能力與調整裝備，形成「配裝 → 對戰 → 成長 → 再配裝」的循環。

## 原始彙整文件

原本的單一文件 [X-TANK_ONLINE_資料彙整.md](X-TANK_ONLINE_資料彙整.md) 已改為導覽與研究摘要；完整主題內容拆分在 `docs/` 目錄，避免一份文件同時混合玩法、史料、攻略與資料限制。


---

## 連線復刻開發設計（2026-10-22 新增）

本 repo 原 00–09 為 2000–2002 年《X-TANK ONLINE》的歷史研究文件；**以下 10–20 是為將來實作真正多人連線遊戲而制定的規格草案**。已考證、玩家回顧、未查明與新設計的數值均分開標記，切勿將提案當成原版官方設定。

| 文件 | 主題 |
|---|---|
| [10 開發總規格](docs/10_連線復刻開發總規格.md) | 範圍、分期、版本原則 |
| [11 對戰模式與房間](docs/11_對戰模式與房間規則.md) | 3 種模式、勝負、重生、斷線、開房 |
| [12 武器、道具與技能](docs/12_武器道具與技能效果.md) | 歷史名稱候選、P0 傷害、道具和技能效果 |
| [13 地圖藍圖](docs/13_地圖設計與精確藍圖.md) | 地圖規範、書桌座標與另外 2 張圖設計 |
| [14 坦克平衡](docs/14_八種坦克與數值系統.md) | 8 車、2.0 版歷史排名與 P 數值 |
| [15 連線部署](docs/15_網路架構與安全部署.md) | 權威伺服器、同步、反作弊、免費層限制 |
| [16 帳號／商店](docs/16_帳號商店與成長規格.md) | 背包、貨幣、成長與公平競技 |
| [17 畫面／音效](docs/17_畫面美術音效與輸入.md) | UI、HUD、五種鏡頭、素材授權 |
| [18 開發及驗收](docs/18_開發優先序與驗收清單.md) | 待辦與可驗收的完成定義 |
| [19 史料追蹤](docs/19_史料引用版本差異與待查.md) | 當年來源、回顧來源、文獻矛盾與待查項 |
| [20 配置與協定](docs/20_配置資料結構與網路協定.md) | 資料欄位、WebSocket 訊息與一致性 |

**歷史進度備註：此段記錄 2026-10-22 遊戲程式建立前的文件狀態。現在已有可執行的 0.2.0 遊戲原型；最新版進度見本頁底部。仍未有全天候公開多人伺服器。**

重要發現：2002 年同期報導的「12 張地圖」與宣傳所稱的「50 種背景」不是同一個已核實量；舊 README 的單一玩法資料和韓文回顧可能屬不同版本，對照表見 [19](docs/19_史料引用版本差異與待查.md)。


## 第一個單機版本（歷史版本 0.1.0）
這是最初推出的 3D 單機版本（8 種坦克、三種對戰模式、AI、武器及小地圖）。**此段已被下方 0.2.0 版本取代；0.2.0 已加入 LAN 真人連線，但尚無公開雲端伺服器、正式帳號與原版素材。**從 [Build Windows EXE 工作流程](https://github.com/hub-google/Xtank/actions/workflows/windows-exe.yml) 找到成功的執行，在 Artifacts 下載 \`XTANK-Windows-Portable-EXE\` ZIP，解壓後執行 EXE。詳細玩法和已知限制見 [21 試玩說明](docs/21_實作進度與試玩方式.md)。



## 遊戲程式現行版本：0.2.2（待完整正式驗收）

這個儲存庫已由歷史資料整理進入遊戲實作階段。最新 **Windows Portable EXE** 提供巨型書桌 3D 射擊、8 台車、個人／團隊／持旗對戰、7 種武器、6 種道具與 AI，並可讓最多 8 名真人在同一個 **LAN 房間**連線（未滿房由 AI 補位）。房間中的生命、命中、旗戰計分與物理規則由 WebSocket 伺服器運算。

**[下載最新 Windows EXE（請選最新成功的 Actions 執行）](https://github.com/hub-google/Xtank/actions/workflows/windows-exe.yml)**

**[多人連線及 EXE 操作教學](docs/22_多人連線與EXE試玩.md)**

注意：目前**沒有公開 24 小時的線上遊戲伺服器**。跨不同網路的玩家需要自行部署可連線的 WSS 主機；只靠 GitHub Pages 不足以支援持續多人對戰。完整歷史地圖、全部官方武器、正式帳號、商城與經驗成長已有資料庫及玩家介面程式，但尚待完整 Windows EXE 端到端驗收。這不是宣稱已完成全部 X-TANK 復刻。

開發者使用 Node.js 22+：
\`npm install\`、\`npm test\`、\`npm run build\`、\`npm run server\`（獨立伺服器）或 \`npm run desktop\`（Electron）。


### 2026-10-27 修正：三地圖實際可選
最新程式已加入「巨型書桌、棋盤戰場、電路板戰場」三地圖選單，連線房間由主機選定地圖、伺服器統一碰撞物理並同步給所有客戶端。若之前的 EXE 點開始沒有反應，請從最新成功的 Actions Build Windows EXE 重新下載；不要沿用舊壓縮檔。


## 完整產品規格、Supabase 永久資料庫及 EXE 全流程 QA（2026-10-27）

- [27｜3 組已建立並驗證可登入的測試帳號與跨對話使用說明](docs/27_測試帳號與跨對話接續.md)：真實密碼留在 Supabase 私有表，不公開提交至 GitHub。

- [24｜X-TANK 完整遊戲 PRD](docs/24_完整遊戲PRD.md)：從開 EXE、登入、選坦克、機庫、商店、房間、戰鬥、結算、永久成長到退出的完整產品需求及驗收。
- [25｜Supabase 完整資料庫架構](docs/25_Supabase完整資料庫架構.md)：Game 專案文件記錄 `xtank` 共 66 張資料表並開啟 RLS。玩家帳號、商店及社群等介面已存在，仍需正式 EXE 端到端驗收。
- [26｜完整遊戲端到端測試計畫](docs/26_完整遊戲端到端測試計畫.md)：Windows 原生 EXE、多人體驗、登入、經濟、重連、戰績、作弊、效能及逐項證據的完整 QA 契約。
- [Supabase Migration SQL](supabase/migrations/20261027_xtank_62_table_game_schema_v1.sql)；[交易程序](supabase/migrations/20261027_xtank_secure_economy_procedures_v1.sql)；[商店一致性修正與初始商品](supabase/migrations/20261027_xtank_shop_checkout_consistency_v2.sql)。


## 2026-10-27 開發進度同步（依原始碼核查）
目前 package.json 版本 **0.2.2**；舊版 0.2.0 說明為歷史資訊，不是最新發行版。正式完整產品仍未達成。

| 工作流 / 能力 | 本次確認情況 | 正式驗收 |
| --- | --- | --- |
| 8 車、3 模式、3 張地圖、LAN 權威戰鬥 | 程式及測試案例存在 | 尚需最新 Windows EXE 全案例證據 |
| 公開/密碼房、快速配對、READY、房間聊天 | server/host.cjs 與 test/multiplayer.test.js 有實作 | 單元/協定測試存在；非跨網正式驗收 |
| 官方房間 3 秒倒數 | 已修正伺服器實際等待從 2.1 秒為 3.0 秒（commit 71393dc） | 尚待 CI 執行確認 |
| 永久資料 | Supabase 文件記錄 66 張資料表（62 業務表、2 QA、2 帳務表） | 資料庫建立不代表 EXE 全流程已完成 |
| 帳號、機庫、購買與配裝 | 已有模擬後端 GUI 測試及正式介面規格 | 真 Supabase 登入、購買、結算、重登入仍待真實 E2E |
| 官方公網 WSS | 尚無經驗收的 24 小時正式端點 | BLOCKED |
| 社交、公會、賽季、任務、郵件、管理後台 | 已有部分表及規格 | 尚未完整實作與驗收 |

**完成標準**：兩台不同網路上的原生 Windows EXE，實際註冊/登入、選車配裝、購買、加入官方房間、對戰、權威結算、金幣及 XP 唯一入帳、關閉重登入資料一致；再完成社交/營運與安全壓測。未取得對應 Actions 測試證據前不得標記 PASS。

本次變更：`server/host.cjs` 對正式對戰 READY 倒數時間修正；此版本沒有宣稱已完成所有功能或通過實機驗收。避免與其他開發對話並行寫入同一檔案，後續修改須先取得最新檔案 SHA。


### 2026-10-27 多人房間房主斷線恢復修正
- 修復 `server/host.cjs`：當房間最後一名線上玩家（房主）離線，原邏輯將 `hostId` 設為 `null`，其在 30 秒重連期限內用 `RESUME` 回來時，無法恢復房主資格，導致不能按 `START`。現在若原房主席位空缺，會在有效 session 重連時恢復房主權限。
- 新增 `test/multiplayer.test.js` 回歸案例：建房 → 唯一房主離線 → 同 session 恢復 → 確認 `JOINED.host` 與 `LOBBY.hostId` → 第二人加入 → 房主成功開局。
- 程式 commit：`f67a852`；測試 commit：`6262036`。
- **驗收狀態：程式與測試已推送，但本環境無法直接存取 GitHub 原始碼以執行本機整合測試，且未取得最新 Actions PASS；未標記正式驗收完成。**


### 2026-10-27 本輪整合：玩家道具配裝正式接入戰鬥驗證

- `src/account.js` 已加入 F1–F6 六種道具的配裝欄位（第七槽保留），以 `xtank_save_loadout` 持久化武器及道具欄位；僅列出已擁有的道具。
- `server/official.cjs` 現在只允許玩家使用**已登入身份、已選用坦克的有效配裝內**且背包持有的消耗品；不再將全部背包道具自動發進官方對局。
- `test/official-match-e2e.test.cjs` 增加「未裝備的道具即使背包有 9 個仍不能使用」的 WebSocket 正式模式 mock-DB 回歸測試；`scripts/windows-gui-qa.cjs` 增加 Windows EXE 模擬 API 的道具配裝儲存操作。
- 程式提交：[道具配裝 UI](https://github.com/hub-google/Xtank/commit/93ed990f3dd54ae9d835cfc985553b03a8a750b3) / [正式房間配裝驗證](https://github.com/hub-google/Xtank/commit/4021ff69f2d888c8c8b2b9f6ed1447b9c42bc1bc) / [對戰測試](https://github.com/hub-google/Xtank/commit/eb6b03e8f25cba4f2a59f9b5b05718a86184bb26) / [GUI 測試](https://github.com/hub-google/Xtank/commit/516d309c83825e558f6540319e7075f1bdf26051)。
- **本輪 Actions 狀態須以最新 [Windows EXE 工作流程](https://github.com/hub-google/Xtank/actions/workflows/windows-exe.yml) 實際結果為準；提交程式不等於 PASS。** 目前仍未有已驗證全天候公網 WSS，也未取得兩台不同網路原生 EXE 真實全流程證據。



### 2026-10-27 對戰結算與再戰流程可靠性修正

- 正式賽事在 Supabase 獎勵確認前**不能重設房間**；收到 `MATCH_SETTLEMENT_PENDING` 會保持結算畫面，不假裝下一局已準備完成。
- 玩家（包含非房主）在賽事完成且確認入帳後可以要求回到房間；伺服器以 `LOBBY` 確認後客戶端才切換畫面，不會自行預先切換而造成狀態分歧。
- 每局開始重設對應的 `officialMatchId`，避免沿用上一場成功結果解除下一場的入帳鎖。
- 持久化 outbox 即使在最初數次儲存失敗、稍後自動重送成功，也會回報 `MATCH_SAVED`，避免玩家永久卡在「結算等待」。
- 已新增多玩家及 Supabase 模擬故障的自動回歸測試：`test/official-match-e2e.test.cjs`、`test/official-recovery.test.cjs`。
- 本次核心程式提交：`bf9b881`、`a9b0396`、`e8c2f67`、`3fe8b05`、`0c06f31`、`eed5dea`、`3a5e13e`。依 [Windows EXE Actions](https://github.com/hub-google/Xtank/actions/workflows/windows-exe.yml) 的最新成功 Run 判定是否通過單元測試、建置和 scoped GUI；**scoped GUI 不等於完整發行驗收**。

**仍未具備正式版交付證據：** 持續營運的公開 WSS 主機、跨不同網路的兩台 Windows EXE 真實玩家端到端驗收、全部 A–H 情境與長時間安全壓力測試。在完成前版本維持 0.2.2 開發中，不標記正式發行。


### 2026-10-27 斷線與未完成賽事保護（附實際測試）

- 修復 WebSocket 房間清理：最後一位玩家逾時離線時，若權威引擎仍在 `live` 階段，不得直接刪除房間並中斷該局。引擎自然結束後才可清除無人的房間。
- `RESUME` 重新加入現在會檢查伺服器端的 30 秒斷線寬限期；超時 session 不可復活。
- 新增 `test/room-lifecycle.test.js`，涵蓋中途無人離線與過期 session；初次 Windows CI 發現新測試事件時序競態，已於 [e89feb5](https://github.com/hub-google/Xtank/commit/e89feb58510d8aa2d3845a04f30a9c46f9e0a891) 修正。
- 程式碼提交 [ab5dd50](https://github.com/hub-google/Xtank/commit/ab5dd500876cae0b41080f7ca05f0345d8be6801)，測試提交 [a78e500](https://github.com/hub-google/Xtank/commit/a78e5006bfd7f2484f237038d00d8d288f61401b)。**是否通過測試以對應 GitHub Actions 最終結果為準**。
- 尚未完成的交付門檻不變：官方持續公網 WSS 部署、兩台不同網路原生 Windows EXE 完整真人驗收、真實 Supabase 結算與重啟、72 組完整 GUI／耐久性／安全測試。此項修復不代表正式版已完成。


## 2026-10-27 本輪繼續開發：戰鬥時鐘、重連安全與 72 組 Windows GUI

本輪新增與修復以下**實際程式碼**，已直接推送 `main`：

- **正式對戰結算介面**：`src/game.js` 會顯示「官方獎勵入帳中」，直到伺服器發出 `MATCH_SAVED` 才允許返回房間；避免玩家在尚未確認入帳時誤以為已完成。
- **權威伺服器 20Hz 固定時間步**：`server/fixed-step-clock.cjs` 以單調時鐘補算短暫 event-loop 停頓後錯過的 tick，最多一次追趕 5 步，避免跑到無界迴圈；`test/fixed-step-clock.test.cjs` 及多人 socket 測試覆蓋此行為。
- **密碼房安全效能**：`server/host.cjs` 使用非同步 scrypt 驗證加入密碼，另阻擋同一 WebSocket 並行 `JOIN`；其他房間不應因惡意密碼嘗試而卡頓。
- **官方帳號斷線續連**：`src/online.js` 每次 `RESUME` 前向 `xtankAccount` 要求最新 Supabase access token；登入被撤銷時停止重試並顯示重新登入訊息，LAN 遊客仍可不帶 JWT 續連。回歸測試見 `test/online-resume.test.js`。
- **Windows 72 組 GUI QA**：同一份 `.github/workflows/windows-exe.yml` 現在於程式 push 時額外執行 8 車 × 3 模式 × 3 地圖 GUI 測試；手動 `qa_filter=^` 可進行整份 GUI QA。尚需使用各次 Actions 的 `REPORT.md` 區分 PASS、FAIL、BLOCKED，不能因為程式存在便宣稱完整驗收。
- **公網部署藍圖**：新增 `render.yaml`、[正式公網 WSS 部署與交付驗收](docs/28_正式公網部署與交付驗收.md)。已具備 Docker/Render 單一節點、持久化結算 outbox 和 server-only Supabase secret 的部署規格；**尚未在 Render 實際建立或驗收公開服務**。

建置與測試：[Windows EXE Actions](https://github.com/hub-google/Xtank/actions/workflows/windows-exe.yml)。GitHub 原始碼更新與 Windows CI 通過只代表各自的項目通過，**完整正式版仍以真實兩網 Windows EXE、正式 WSS、永久結算、防作弊、長時間測試皆具證據才算完成**。


### 2026-10-27 自訂遊戲鍵位（程式已提交，待最新 Windows EXE QA）

- 主畫面展開「**自訂鍵位（儲存於本機）**」，即可逐一指定前後左右移動、射擊、技能、暫停、7 個武器槽及 6 個道具槽（共 20 個動作），或按「恢復預設鍵位」。
- 快捷鍵使用實體按鍵碼（`KeyboardEvent.code`）而不是字元，重複指定會自動交換兩個動作，避免某個操作變得無法使用。Esc 保留給選單。
- 本機 `localStorage` 保存按鍵設定；目前尚未同步至 Supabase 帳號，換另一台 Windows 裝置需重新設定。
- 新增 `src/controls.js` 與 `test/controls.test.js`，並修改 `src/game.js`、`index.html`、`src/style.css`。程式提交：[c5accb3](https://github.com/hub-google/Xtank/commit/c5accb3e8e7f4e60e6a3c5aa82045022cb158dd0)、[424a677](https://github.com/hub-google/Xtank/commit/424a677095ad4371158d5511a61f91679e31342a)、[a00af46](https://github.com/hub-google/Xtank/commit/a00af4660d6912a3cf877530851e98e353c37e78)、[2521d91](https://github.com/hub-google/Xtank/commit/2521d91a319b683155011b33c3b21d31ddfa0186)。
- 版本仍為開發版；鍵位功能應以**含此 commit 的 GitHub Actions**編譯、單元測試及 Windows 原生 EXE GUI 驗證後，再標記正式完成。


### 2026-10-27 防止並行開發中斷正式 Windows QA

由於多個開發工作持續向 `main` push，原本單一 `cancel-in-progress` 會令所有耗時 Windows GUI 測試在 EXE 打包或 72-case 執行前不斷取消。現在 `.github/workflows/windows-exe.yml` 以 Git 分支 ref 分組，主線仍維持「同分支只跑最新」，並新增固定版本的 [release-validation/20261027-full-gui](https://github.com/hub-google/Xtank/tree/release-validation/20261027-full-gui) 驗收分支。

- [獨立 Windows QA Run #151](https://github.com/hub-google/Xtank/actions/runs/40506020053)：驗收分支將獨立完成 Node、Docker、EXE、72 組 GUI，不因主線持續開發而取消。
- 此分支**不是正式版本標籤或已通過證書**；只能在 GitHub Actions job 成功且逐項證據確認後，標示實際 PASS。


## 2026-10-27 原生 Windows 72 組矩陣失敗修復（最新）
- 已檢視失敗的 [Actions #40506020053](https://github.com/hub-google/Xtank/actions/runs/40506020053)：45 項 Node 測試及 EXE 封裝成功，原生 GUI 有 `B-D-FFA-desk`（能力驗證）與 `B-D-FLAG_HOLD-chess`（無法再次找到開始按鈕）失敗，因此該次**整體 FAIL**。
- [4f61522](https://github.com/hub-google/Xtank/commit/4f61522a777c8fef7fe3a2c2136948036a142811) 修復每次切換地圖與場次未釋放 WebGL 幾何和材質的資源洩漏，包含坦克、子彈、煙霧、修復範圍與命中特效；共享材質保留不做誤釋放。
- [0b4cc37](https://github.com/hub-google/Xtank/commit/0b4cc374c58e181f9580170fda508c64f09cf534) 增加原生 EXE 的 GPU 幾何數量上界檢查、技能觸發觀察窗口、鍵位重新載入驗證，以及 QA 失敗後對下一場的恢復。
- **驗收中**：[最新 Windows QA #40510935317](https://github.com/hub-google/Xtank/actions/runs/40510935317)：Node 單元測試、Vite 建置、Portable EXE 封裝及 Docker 健康測試通過；完整 72 組 GUI 結論待定，不能列為 PASS。
- 為避免取消上述正在執行的完整矩陣，五鏡頭功能先放在獨立 [feat/five-gameplay-cameras-20261027](https://github.com/hub-google/Xtank/tree/feat/five-gameplay-cameras-20261027) 分支，已進行程式語法檢查但仍需實際 Windows EXE 測試，**尚未併入 main**。
- 尚缺正式公網 WSS 常駐服務、真實跨網 Windows 雙客戶端至 Supabase 持久化結算的完整驗收、正式服務資安/耐久驗收，以及未完成的歷史特色與內容。**正式版仍未完成**。


## 2026-10-27｜GUI QA 真實失敗根因與修正後證據（覆蓋上文舊狀態）
- 舊單一工作 [#40510935317](https://github.com/hub-google/Xtank/actions/runs/40510935317) 已確定 **FAIL**：`A-account-frontend-mocked-backend` 最後登出後帳號 overlay 仍可見，阻擋後續 `#startButton` 等操作；持續出現 30 秒 Playwright click timeout，不能誤認為 72 種戰鬥邏輯都失敗。
- 已在 [93cfacb](https://github.com/hub-google/Xtank/commit/93cfacb865b0d6c3f037565a58912ff8a06bc5fc) 修正 `scripts/windows-gui-qa.cjs`：每個場次先進入遊客模式，登出/重載後重設 overlay；沒有繞過一般按鈕點擊或使用虛構診斷資料。
- 為縮短回饋並隔離故障，Windows Actions 已改為先編譯一次原生 EXE，再由 **8 個坦克分組 + 1 個基本 UI 分組**各自在獨立 Windows runner 啟動真實 EXE；每組上傳 screenshot、trace、results.json。
- [#40519953734](https://github.com/hub-google/Xtank/actions/runs/40519953734) 是**包含這些修正的最新版原生驗收**。已確認 X/A/M/R/H/O/S 七組共 **63/72 GUI 組合 SUCCESS**，另外 `A-five-camera-modes` 與改鍵持久化 GUI 亦成功；D 坦克 9 組仍須看 job 最終結論，不得提前計為成功。Node 單元測試、程式建置、EXE 打包、Docker 健康均 PASS。
- 五視角功能和非阻塞密碼房建立已從獨立分支整合入 `main`；`C` 切換五種視角，支持自訂鍵位。版本仍是 **0.2.2 開發版**。
- 新連線上限、閒置 WebSocket 斷線清理與動態 HUD 鍵位提示已推送獨立 [PR #1](https://github.com/hub-google/Xtank/pull/1)；[隔離 CI #40520933786](https://github.com/hub-google/Xtank/actions/runs/40520933786) 單元測試及建置成功，合併前不可視為正式主分支功能。
- **最後交付缺口：** 尚無正式公開 WSS/TLS 常駐主機、兩台不同網路 Windows EXE 真人官方對局與真 Supabase 寫入/重啟 E2E 及長時間/壓力與安全驗收，因此不得稱正式版全部完成。


## 2026-10-27｜72／72 原生 EXE GUI 案例通過與剩餘正式交付門檻
- [Run #40519953734](https://github.com/hub-google/Xtank/actions/runs/40519953734) 原生 Windows EXE 的 X/D/M/R/H/A/O/S × FFA/TDM/FLAG_HOLD × desk/chess/circuit **共 72 個單獨場次皆記錄 PASS**。其中 D 坦克九組確實均在 14:28–14:30 UTC 顯示 PASS。
- 該 Run 整體仍為 **FAIL**，原因不是 72 種組合失敗，而是 QA 用 `filter.source.includes('D-')` 判斷是否啟動第二台 EXE；`^B-D-` 也含 `D-`，導致在完成 D 的九場後無條件啟動 LAN 副客戶端，連不上 Chrome DevTools 而報錯。
- 由 [PR #1](https://github.com/hub-google/Xtank/pull/1) squash merge 到 main：[310472d](https://github.com/hub-google/Xtank/commit/310472d81f842bfe3d47022bc2fbe3fa3e625610)。改成只在篩選真正的 `D-LAN-create-join-start-sync-reconnect` 場次時啟動第二台 EXE，另加 `scripts/qa-scope.cjs`、`test/qa-scope.test.cjs` 防再犯。
- 同一 commit 包含 WebSocket 512 連線上限、45 秒未加入房間的匿名連線清理，以及自訂快捷鍵在 HUD 和暫停文字同步更新，獨立 [安全 CI #40520933786](https://github.com/hub-google/Xtank/actions/runs/40520933786) 測試及建置通過。
- 新主分支原生完整驗收 [#40523660546](https://github.com/hub-google/Xtank/actions/runs/40523660546) 已啟動。**只有該最新版 Run 的 jobs 全綠才可宣稱最新版整套 GUI QA 通過**。
- 對戰 72-case matrix 只證實各車/模式/地圖能在真 EXE 啟動、渲染並基本操作；不是每種組合都跑完整賽事到 DB 結算。跨網真人 EXE、官方持久 WSS/TLS、真 Supabase 獎勵完整 E2E、耐久負載與版權原作內容仍是未完成的 P0/P2。


## 2026-10-28 持續開發：雙原生 EXE、斷線安全與正式結算
- 原版 72 組 Windows EXE（8 車 × 3 模式 × 3 地圖）在 [#40523660546](https://github.com/hub-google/Xtank/actions/runs/40523660546) **整體 SUCCESS**。這是單機組合的實際 GUI 驗收，不代表多人正式公網。
- 獨立 Windows 雙客戶端 [#40524554857](https://github.com/hub-google/Xtank/actions/runs/40524554857) **FAIL**，主要故障是第 2 個 Portable NSIS EXE 無法開啟 CDP 埠；並非已通過多人真人測試。
- 為解決 Windows 多原生客戶端驗收問題，CI 現在會額外上傳 `win-unpacked` 原生 Electron 執行檔。第一個玩家仍使用 Portable EXE，第二個玩家使用獨立的 `win-unpacked` EXE 和隔離的使用者資料夾。透過 `scripts/qa-executable.cjs` 及 `test/qa-executable.test.cjs` 嚴格區分兩個執行檔；若找不到第二個，不會默默重用原 Portable。
- 真雙客戶端的隔離 Windows CI：[release-validation/20261028-dual-exe](https://github.com/hub-google/Xtank/actions/runs/40604243373)。在結果正式完成前不可宣稱雙 EXE 驗收成功；該測試仍是同一個 GitHub runner 的 LAN 環境，**不是跨兩個獨立公網**。
- 官方 `RESUME` 玩家席位在 JWT 驗證期間上鎖，阻止兩條 WebSocket 連線同時消耗舊 token 或接管同一席位；JWT 回來後再次確認席位仍存在、token 未被輪換及 30 秒期限仍有效。
- 比賽的本機 `settlement-outbox.cjs` 在傳給 Supabase 以前對賽果檔案 `fsync`，Linux 正式伺服器另外同步資料夾項目，提升突然斷電時未結算資料可恢復性。
- 伺服器限縮慢速 WebSocket 客戶端的累積輸出緩衝（超過 1 MiB 斷線），避免慢客戶端拖垮權威伺服器記憶體；`/health` 增加匿名連線量、進行中賽事、尚待入帳賽事、RSS 記憶體等統計，不輸出玩家個資或伺服器憑證。
- [isolated backend run #40604857910](https://github.com/hub-google/Xtank/actions/runs/40604857910) **59/59 Node tests PASS**、Vite/server build PASS，包含上述重連競態、慢客戶端、健康檢查與雙 EXE 選路回歸。
- 尚未實際取得官方公開長駐 WSS/TLS 託管、跨不同公網 Windows 真人對局 → 真實 Supabase 發獎 → 關閉重開同步、30 分鐘 8 人壓力驗收；這些仍列為未完成，不能標記正式發行。


## 2026-10-28 新增權威遊戲伺服器 8 人 WebSocket 壓測工具
- `npm run soak:server`：預設使用 8 個獨立 WebSocket 客戶端，每人以 20Hz 輸入到本地權威引擎，收集每位玩家收到的 SNAPSHOT、最大間隔、斷線數及 Node RSS/heap 記憶體；輸出 JSON 到 `qa-evidence/server-soak.json`。
- `XTANK_SOAK_SECONDS=1800 npm run soak:server`：完整 30 分鐘負載測試；此外已新增可於 GitHub Actions 手動指定 1–60 分鐘的 `server-soak.yml`。該工具**刻意不使用 Supabase 正式伺服器金鑰、不連接公網、不產生真玩家獎勵**。
- 初次 20 秒雲端 Linux 實跑：[Actions #40606890813](https://github.com/hub-google/Xtank/actions/runs/40606890813) **SUCCESS**，8 客戶端共 1,600 個 SNAPSHOT、每人 200 個（每人約 10Hz）、零斷線、零錯誤、最大快照間隔 126ms，程序 RSS 約 68MB。
- **30 分鐘完整 soak 尚未實際執行；跨兩個公網的原生 EXE/公網 WSS/Supabase 正式結算也尚未實際通過。** 短版成功不可替代上述完整交付門檻。


## 2026-10-28｜新增正式可操作的畫質／高對比設定
- 已合併 [22a2468](https://github.com/hub-google/Xtank/commit/22a2468a75e4973390ef7a80940015b7c3c48235)：單機和多人 Windows EXE 主畫面可選擇**省電／平衡／高畫質**，實際控制畫面縮放與陰影配置；可開關高對比介面，均在 localStorage 持久保存。
- 安全儲存與回退測試：`src/graphics-settings.js`、`test/graphics-settings.test.js`，含新 `A-display-settings-save-reload` Windows 原生 GUI 測試。
- 真 Windows EXE GUI 實測 [#40606023845](https://github.com/hub-google/Xtank/actions/runs/40606023845) **SUCCESS**，Node [#40606274038](https://github.com/hub-google/Xtank/actions/runs/40606274038) **61/61 PASS**。
- [9afd248](https://github.com/hub-google/Xtank/commit/9afd248bce646b9a380a682220b066bef9ed6dde) 已整合 JWT 重連競態鎖、離線賽果 `fsync`、慢 WebSocket 客戶端背壓與伺服器運維健康指標；對應 59/59 回歸測試 [#40604857910](https://github.com/hub-google/Xtank/actions/runs/40604857910) 成功。
- 目前新版本的完整 72-case main CI 以 [#40607260097](https://github.com/hub-google/Xtank/actions/runs/40607260097) 的**最後結果**判斷，不可把舊版 [#40523660546](https://github.com/hub-google/Xtank/actions/runs/40523660546) SUCCESS 套用到最新版本。雙原生 Windows E2E 仍未通過；獨立 GUI/GPU 診斷在 [release-validation/20261028-dual-bootstrap](https://github.com/hub-google/Xtank/tree/release-validation/20261028-dual-bootstrap) 分支。
- 真實部署公網 WSS 與由不同公網 Windows EXE 到 Supabase 結算仍缺可管理常駐主機，維持未完成。版本尚非正式發行。

## 2026-10-28｜續作：結算恢復、對戰重賽與 WSS 關閉保護

本次只開發功能，**未執行打包、測試，也未觸發新的 GitHub Actions**。

- **異常對局退款與自動重試**：官方道具預留／遊戲引擎失敗會進入暫停的新對局狀態；資料庫確認全場退款成功後才允許重新準備，失敗會延遲 5～60 秒重試，避免誤把尚未退款的道具當成已退還。
- **房主踢人**：踢掉玩家的同時移除該坦克的人類輸入控制，避免留下無法操作的虛擬佔位。
- **停權玩家仍可正確結算既有場次**：已修正 `public.xtank_record_official_match`，只有在停權前已完成合法 escrow 預留的玩家，才可在停權後完成該場原本的結算，避免其他玩家的獎勵及退款整批堵塞。對停權玩家的後續新對局仍拒絕登入。
- **重賽由在場玩家共同確認**：`BACK_TO_LOBBY` 不再讓單一玩家強制把所有人的結算畫面關掉；所有仍連線的玩家確認後才重設房間，離線玩家不會阻塞重賽。畫面顯示等待人數。
- **結算狀況可觀察**：`/health` 回報待補送的永久儲存賽果數量、最久等待時間、退款待處理房間數；資料夾讀取失敗則健康檢查回傳 503；伺服器正在關閉時拒絕新連線並回傳 503。
- **本輪資料庫 migration**：`supabase/migrations/20261028_xtank_settle_midgame_suspensions.sql`，已套用既有 Game Supabase。

**尚未完成**：雲端服務商實際常駐部署、公開 WSS 網域與 TLS 憑證；因此不能宣稱「24 小時公網已上線」。上述新修改尚未按要求執行驗收。

## 2026-10-29｜雙原生 Windows EXE 驗收：已定位 QA 假陽性，隔離重測

- [Run 40832651893](https://github.com/hub-google/Xtank/actions/runs/40832651893) 與 [Run 40834250986](https://github.com/hub-google/Xtank/actions/runs/40834250986) 的雙原生 EXE job 均為 **CANCELLED**，不是 PASS；後者的 [Artifact 12882675480](https://github.com/hub-google/Xtank/actions/runs/40834250986/artifacts/12882675480) 明確為 **FAIL**：舊測試誤把房主 tick=0、0 坦克與訪客 tick=0.6 判為同步，最終重連逾時，兩端出現 `INVALID_SESSION`／連線中斷。
- 已在主線 [b69c85d](https://github.com/hub-google/Xtank/commit/b69c85dd356bb2d11be6ba4b964d07d2c10fc758) 修正雙原生 EXE QA 的同步條件、權威位移比對、重連前截圖阻塞、SwiftShader 低負載視窗與 WebSocket 診斷紀錄。
- [獨立 Windows 精準重測 40840981932](https://github.com/hub-google/Xtank/actions/runs/40840981932)：固定驗證分支、重用已打包的兩份 EXE，不重跑既有 62 個 Node、72 組矩陣與 30 分鐘壓測；是否通過須看最終 job 和 artifact，**不得預先標 PASS**。
- **仍未完成：** 兩個原生 EXE 的完整 PASS 證據、24 小時公開 WSS/TLS 常駐、跨不同網路的原生 Windows EXE、真實 Supabase 金幣／XP 入帳及重啟持久化 E2E。詳細證據見 [驗收狀態](docs/32_20261029_自動驗收與正式部署狀態.md)。沒有建立付費主機或公開服務端金鑰。
