# 3D Rubik's Cube 規格與設計規劃書 (Spec)

本文件詳述基於純前端技術與 WebGL 的 3D 魔術方塊 (Rubik's Cube) 互動網頁程式設計規格。整體風格採用**極簡工業風 (Minimalist Industrial Style)**，結合精準的物理手感、解法求解器與高度可擴充的 API 介面。

---

## 1. 系統概述 & 技術架構

### 1.1 設計哲學：極簡工業風 (Minimalist Industrial)
本專案不只是一個魔術方塊模擬器，更是一個互動視覺藝術品。我們拋棄傳統色彩飽和度過高、邊框粗糙的玩具質感，轉而採用**高質感工業美學**：
*   **深色背景與氛圍**：深沉、帶有微弱顆粒感的炭黑背景 (`#0A0A0C`)，搭配精緻的網格線 (Grid lines) 與雙向漸層發光球體（Cyan & Orange 霓虹氛圍），營造科技工坊氛圍。
*   **毛玻璃面板 (Glassmorphism)**：所有 UI 互動面板皆採用半透明磨砂玻璃質感 (`backdrop-filter: blur(20px)`)，搭配細緻的極窄邊框與發光陰影。
*   **字體與排版**：採用等寬科技感字體 `Share Tech Mono`（用於計時器、步數與 WCA 記號）與 `Inter`  sans-serif 字體（用於一般說明），以俐落的資訊排版與線條按鈕取代繁雜的裝飾。
*   **精工模型**：方塊主體為霧面、帶有倒角的啞光深炭黑結構 (`#151518`)，塊與塊之間留有極微小間隙 (`0.03` 單位)，使光影流動於縫隙中，突顯立體感。
*   **經典配色升級**：保留經典六色貼紙，但調整為微帶金屬感或高級粉質感的低飽和度高質感色系（如：陽極氧化紅、安全警示橘、鋼鐵藍等）。

### 1.2 技術選型與架構
*   **核心 3D 繪圖**：HTML5 Canvas + WebGL (採用 **Three.js r128** 庫)。
*   **純前端離線架構**：不依賴任何後端服務，完全由瀏覽器端 JavaScript 進行運算與渲染。程式採用全域命名空間序列腳本載入，支援雙擊本地 `index.html` 以 `file://` 協議完全離線單機執行，避免瀏覽器 CORS 跨網域限制。
    *   載入順序：先載入核心解法引擎 `cube-solver.js`，再載入 3D 渲染器 `rubiks-cube-visualizer.js`，最後載入網頁膠水層 `app.js`。
*   **動畫控制**：基於 `requestAnimationFrame` 與高階緩動函數 (Easing Functions) 實現平滑流暢的實時動畫與對齊回彈。

---

## 2. 視覺規格 (Visual Specifications)

### 2.1 魔術方塊配色系統 (Classic Scheme - Industrialized)

| 面 (Face) | 預設方位 | 經典工業配色名稱 | 十六進位色碼 (HEX) | 質感描述 |
| :--- | :--- | :--- | :--- | :--- |
| **U (Up)** | 頂面 | 珍珠鋁白 (Aluminium White) | `#F8FAFC` | 帶微光澤的鋁白色，象徵機械冷冽感 |
| **D (Down)** | 底面 | 工業警示黃 (Signal Yellow) | `#FFD600` | 飽和度適中的安全黃色 |
| **F (Front)** | 前面 | 陽極氧化紅 (Anodized Red) | `#D50000` | 深邃且沉穩的金屬質紅色 |
| **B (Back)** | 後面 | 安全警示橘 (Safety Orange) | `#FF6D00` | 亮眼但不刺眼的工業安全橘 |
| **L (Left)** | 左面 | 鐵青綠 (Acid Green / Teal) | `#00E676` | 精密儀器般的螢光綠色 |
| **R (Right)** | 右面 | 鋼鐵深藍 (Steel Blue) | `#2979FF` | 科技感十足的亮鋼藍色 |
| **Core (Body)**| 內骨架 | 啞光碳黑 (Matte Carbon) | `#151518` | 霧面、不反光的深炭黑色塑膠骨架 |

### 2.2 3D 幾何體與光影規格
*   **方塊單體間距**：`spacing = 1.03`，在 `0.97 * 0.97 * 0.97` 的 Cubie 基礎上，塊與塊之間留有 `0.03` 單位的極微小間隙，以呈現精準的物理分縫。
*   **貼紙幾何體**：使用 `THREE.ExtrudeGeometry` 產生帶倒角的 3D 立體貼紙，尺寸為 `0.78 * 0.78`，倒角半徑 `0.08`，擠出厚度 `0.015`。
*   **貼紙材質**：使用 `THREE.MeshStandardMaterial`，粗糙度 (`roughness`) 設為 `0.15`，金屬度 (`metalness`) 設為 `0.1`，並設置自發光屬性 `emissiveIntensity = 0.06` 讓邊緣帶有高科技微光。
*   **環境光源**：
    *   **環境光 (Ambient Light)**：強度為 `0.4`。
    *   **主方向光 (Directional Light)**：位置置於 `(10, 18, 12)`，強度 `0.7`。啟用陰影投射 (`castShadow = true`)，並使用 `THREE.PCFSoftShadowMap` (影圖大小 `1024x1024`，陰影 bias 設為 `-0.0005`，以確保倒角陰影細緻無噪點)。
    *   **背光/補光 (Directional Light)**：位置置於 `(-10, -5, -12)`，強度 `0.25`，不投影陰影，用以照亮背光面維護可讀性。

### 2.3 UI 介面設計 (Minimalist UI)
*   **版面配置 (Workspace Layout)**：
    *   採用三欄式網格排版（寬度小於 1024px 時隱藏右邊欄，小於 768px 時自適應改為單欄垂直排版）。
    *   **中央區域**：自適應 WebGL 畫布容器，預設滑鼠抓取 (`grab`/`grabbing`) 指標。
    *   **左側面板 (Stats Panel)**：高質感毛玻璃面板，顯示高精度計時器 (高精度 `10ms` 刷新)、當前總轉動步數 (Moves) 與求解器狀態 (Solver Status: IDLE / PLAYING / SOLVED / SCRAMBLING / SOLVING)。
    *   **上方資訊欄 (WCA Notation Overlay)**：在頂部中央以毛玻璃面板顯示**打亂公式**或**玩家的轉動序列**。
    *   **右側面板 (Guide Panel)**：顯示互動說明（空底拖曳旋轉、滑輪縮放、方塊拖動）。
    *   **底部控制列 (App Controls)**：
        *   `AUTO_SCRAMBLE`：以快速動畫隨機旋轉 20 步打亂方塊。
        *   `REWIND_SOLVE`：逆向重播打亂步驟，實現回退還原。
        *   `ALGORITHMIC_SOLVE`：調用內部 LBL 還原引擎計算解法序列並逐步播放。
        *   `RESET_STATE`：瞬間將方塊歸位至 Solved 狀態並重置統計。
        *   `ALIGN_VIEW`：相機平滑旋轉回初始的 isometric 等角視角。
*   **CSS 設計系統關鍵 Tokens**：
    *   `--bg-primary: #0A0A0C`
    *   `--accent-cyan: #38bdf8`
    *   `--accent-orange: #ff9100`
    *   `--text-high: #f8fafc`
    *   `--font-mono: 'Share Tech Mono', 'Courier New', monospace;`

---

## 3. 操作互動機制 (Interaction Mechanics)

### 3.1 視角控制 (Camera View Control)
*   **相機投影**：`THREE.OrthographicCamera` 確保平行線不交會，呈現經典工程製圖比例。
    *   預設相機位置置於 `(12, 12, 12)`，預設視角 Yaw = `45°` (`Math.PI / 4`)，Pitch = `~35.264°` (`0.61547` 弧度，計算式為 `Math.asin(1 / Math.sqrt(3))`)。
*   **旋轉視角 (Orbit)**：滑鼠左鍵（或單指觸控）在畫布**空白處**按住並拖曳。
*   **平滑阻尼與慣性 (Damping)**：在 `_animate()` 循環中，使用 Lerp 係數為 `0.08` 的平滑過渡公式，讓視角旋轉與縮放擁有極具流暢感的慣性滑行效果：
    ```javascript
    this.currentYaw += (this.targetYaw - this.currentYaw) * 0.08;
    this.currentPitch += (this.targetPitch - this.currentPitch) * 0.08;
    this.zoomCurrent += (this.zoomTarget - this.zoomCurrent) * 0.08;
    ```
*   **視角遠近 (Zoom)**：
    *   滾輪滾動，或觸控雙指捏合。限制相機的縮放範圍為 `[0.65, 1.7]`，防止破面或過小。

### 3.2 方塊層級旋轉 (Layer Rotation - Raycasting)
為實現直覺且具有真實手感的操作，系統採用以下 3D 向量投影演算法：

```mermaid
graph TD
    A[滑鼠按下/觸控開始] --> B{是否點選到 sticker?}
    B -- 否 --> C[啟用相機 Orbit 旋轉模式]
    B -- 是 --> D[鎖定 clickedSticker / 計算 worldNormal]
    D --> E[滑鼠/觸控拖動]
    E --> F{拖曳位移量是否超過 0.03?}
    F -- 否 --> G[保持靜止]
    F -- 是 --> H[計算 2D 螢幕拖曳向量]
    H --> I[取得貼紙 3D 切線向量投影至 2D 螢幕之 normal/tangent 向量]
    I --> J[利用 Dot Product 決定使用者欲滑動的方向與旋轉軸]
    J --> K[鎖定該 Layer、過濾所有同層 Cubies 並附著至臨時 pivot Group]
    K --> L[滑動距離線性映射至 pivot 旋轉角 theta]
    L --> M[滑鼠釋放/觸控結束]
    M --> N{theta 絕對值是否大於等於 45 度 0.785 弧度?}
    N -- 是 --> O[平滑旋轉至 90 度 / 更新邏輯位置與步數 / 判定 Solved]
    N -- 否 --> P[平滑回彈至 0 度]
    O --> Q[解除附著 / 銷毀 pivot Group]
    P --> Q
```

1.  **點選判定**：滑鼠按下時利用 `THREE.Raycaster` 射線與貼紙集 `stickersList` 進行相交檢測。若選中，計算選中貼紙在世界座標系下的法向量 $\vec{n}$ (World Normal)。
2.  **確定滑動方向與旋轉軸**：當滑動距離大於 `0.03` 時，確定使用者的滑動意圖：
    *   根據貼紙 World Normal $\vec{n}$ 的主軸方向（X、Y 或 Z），計算對應的兩個 3D 空間切線向量 $\vec{t}_1, \vec{t}_2$。
    *   將魔術方塊目前的旋轉姿態應用於這兩個切線，再將其投影至 2D 螢幕空間得到螢幕切線向量 $\vec{u}_{screen}, \vec{v}_{screen}$。
    *   計算玩家的 2D 螢幕拖曳向量 $\vec{d}_{screen}$ 與這兩個投影向量的點積 (Dot Product)：
        $$\text{Score}_1 = \vec{d}_{screen} \cdot \vec{u}_{screen}, \quad \text{Score}_2 = \vec{d}_{screen} \cdot \vec{v}_{screen}$$
    *   選擇絕對值較大者作為滑動方向。對應的 3D 旋轉軸心即為法向量 $\vec{n}$ 與該切線的叉積 (Cross Product)，並對齊到 X/Y/Z 主軸。
3.  **附著與拖拽**：
    *   建立一個臨時的 `THREE.Group`（命名為 `pivot`）置於 `cubeGroup` 下。
    *   篩選出當前在該旋轉軸層（由 `layer = Math.round(position.dot(axisVec) / spacing)` 計算所得，值為 -1, 0, 1）的所有 Cubie，並將其附著至 `pivot`。
    *   後續的拖曳偏移直接線性映射為 `pivot.rotation[axisName]`，限制於 $[-\pi/2, \pi/2]$。在此期間禁止相機 Orbit 旋轉。
4.  **對齊與釋放 (Snapping)**：
    *   滑鼠/觸控釋放時，若旋轉角度絕對值 $\ge 0.785$ 弧 ($45^\circ$)，則執行動畫對齊旋轉至 $\pm 90^\circ$，否則回彈至 $0^\circ$。
    *   對齊動畫在 `280ms` 內使用 **Cubic Ease-Out** 曲線完成。
    *   對齊完成後，將 Cubie 解除附著回 `cubeGroup`，更新每個塊的 `currentCoords` 邏輯座標。
    *   若是有效旋轉，計算標準 WCA 步數記號，累加步數並進行還原狀態判定。

---

## 4. JavaScript 呼叫介面與模組設計 (API Specifications)

本系統以 `RubiksCubeVisualizer` ES6 Class 包裝，掛載於全域命名空間中，確保可在離線環境直接載入。

### 4.1 引入與初始化 API

```html
<!-- 依序載入腳本，相容 file:// 協議 -->
<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
<script src="cube-solver.js"></script>
<script src="rubiks-cube-visualizer.js"></script>
```

```javascript
// 初始化 3D 畫面
const container = document.getElementById('cube-container');
const cube = new window.RubiksCubeVisualizer(container, {
  size: 3,                  // 方塊階數 (預設為 3)
  theme: 'industrial-dark', // 主題風格
  speed: 1.0,               // 全域動畫速度
  interactive: true,        // 是否啟用滑鼠/觸控手勢操作
  showUI: true              // 是否顯示內部配置
});
```

### 4.2 對外方法 (Public Methods)

*   **`cube.scramble(steps = 20, callback = null)`**：
    自動隨機打亂魔術方塊。單步旋轉動畫時長縮短至快速的 `110ms`。打亂路徑會記錄於內部 `cube.scrambleHistory` 數組中，最後觸發狀態改變事件，並執行 `callback(scrambleFormula)`。
*   **`cube.reset()`**：
    瞬間重設所有 Cubie 位置與旋轉角度至還原狀態，不播放任何動畫，並重置轉動歷史與計時狀態。
*   **`cube.solveRewind(callback = null)`**：
    回退還原模式。讀取 `scrambleHistory` 逆向產生相反動作序列並依次播放，單步動畫時間為快速的 `120ms`，結束後分發 `solved` 事件。
*   **`cube.solveAlgorithmic(callback = null)`**：
    演算法求解模式。首先調用 `getFaceletString()` 分析當前 54 面片狀態，隨後調用解法引擎 `CubeSolver.solve()` 計算解法公式，並以標準的 `350ms` 單步速度播放旋轉動畫，結束後分發 `solved` 事件，並回傳解法字串。
*   **`cube.applyMoves(movesString, callback = null, duration = 300)`**：
    執行並播放 WCA 標準旋轉公式（如 `"R U R' U'"`），支援設定單步時長，執行完畢後調用 `callback`。
*   **`cube.getFaceletString()`**：
    解析當前 3D 方塊的各面貼紙顏色，轉換並回傳 WCA 標準的 54 長度 Facelet 字串（由 'U','D','F','B','L','R' 組成），用於求解器對接。
*   **`cube.resetView()`**：
    鏡頭在 `500ms` 內使用平滑 Cubic Ease-Out 動畫，將 Yaw, Pitch 與 Zoom 彈回初始預設比例。
*   **`cube.destroy()`**：
    釋放 WebGL 渲染器記憶體，清空容器 HTML 並解除綁定所有事件。
*   **`cube.on(eventName, fn)`**：
    訂閱內部視覺器事件。

### 4.3 事件系統 (Event System)

*   **`moveStart`**：在每個轉動步驟動畫開始時觸發。
    *   回傳參數：`{ notation: 'R' }` ( WCA 轉動標記 )
*   **`moveComplete`**：在每個轉動步驟對齊完畢時觸發。
    *   回傳參數：`{ notation: 'R', totalMoves: 5 }`
*   **`solved`**：當檢測到魔術方塊達成還原狀態時觸發。
    *   無回傳參數。
*   **`stateChange`**：當方塊進行 reset 或 scramble 完成時觸發。
    *   無回傳參數。

---

## 5. 解法求解器與 WCA 轉換規格 (Solver Specifications)

解法模組封裝在 `CubeSolver` 全域命名空間中，提供一套純 JavaScript 的 Layer-by-Layer (LBL) 解法引擎，並包含步驟合併優化。

### 5.1 狀態字串定義 (54-Facelet String)
以一組長度為 54 個字元的字串代表方塊狀態，字元為 `'U', 'D', 'F', 'B', 'L', 'R'`，索引對應魔術方塊在展開圖下的貼紙位置：
```
            [ 0  1  2]
            [ 3  4  5]
            [ 6  7  8] (U)
[36 37 38]  [18 19 20]  [ 9 10 11]  [45 46 47]
[39 40 41]  [21 22 23]  [12 13 14]  [48 49 50]
[42 43 44]  [24 25 26]  [15 16 17]  [51 52 53] (L, F, R, B)
            [27 28 29]
            [30 31 32]
            [33 34 35] (D)
```

### 5.2 層先法求解步驟 (LBL Solver Engine)
當執行 `CubeSolver.solve(state)` 時，求解器以確定性邏輯逐步還原：
1.  **白十字還原 (White Cross)**：在 U 面上定位並轉動棱塊，使頂部邊緣 (UF、UR、UB、UL) 與白色中心及側面中心顏色相符。
2.  **第一層角塊還原 (White Corners)**：尋找帶白色的四個角塊，利用 D 層旋轉將其置於對應槽位下方，套用角塊插入法 `R D R' D'` 將其歸位且轉正。
3.  **中層棱塊還原 (Second Layer Edges)**：完成四個側面中層棱塊 (FL、FR、BL、BR)。依據中心色對齊 D 層，再套用左右中層棱塊置換算法（如 `D L D' L' D' F' D F` ）。
4.  **底層黃十字朝向 (OLL Cross)**：在 D 面上將四個黃色棱塊朝向翻正，根據點型、L型、一字型狀態，套用 `F R U R' U' F'`。
5.  **底層黃角塊朝向 (OLL Corners)**：套用 Sune 算法 `R U R' U R U2 R'` 旋轉底層角塊，使得 D 面九個面片全部呈現黃色。
6.  **底層角塊排列歸位 (PLL Corners)**：尋找相鄰同色角塊（Headlights），將其置於後方並套用 T-Perm 算法 `R U R' U' R' F R2 U' R' U' R U R' F'` 進行角塊排列。
7.  **底層棱塊排列歸位 (PLL Edges)**：套用 U-Perm 算法 `R U' R U R U R U' R' U' R2` 進行最後棱塊交換。
8.  **最終對齊**：微調 D 層對齊完成，最終回傳經過 `optimizeMoves()` 優化（合併如 `R R` 為 `R2`、消除如 `U U'`）的 WCA 步驟字串。
*   求解器中每一步均包含安全限次，若發生未知錯誤或狀態非法，將回傳 `null`，前端會提示重置方塊。

---

## 6. UI/UX 與動畫物理細節

### 6.1 精準動畫時程配置 (Timing Config)
為達到極佳的視覺流暢度與回饋感，所有轉動與視角轉換的時間參數皆經過精確調整：
*   **單步手動釋放對齊 (Snapping)**：`280ms` (Cubic Ease-Out)，模擬阻尼吸附感。
*   **自動隨機打亂 (Scramble)**：單步 `110ms` 快速動畫。
*   **回退重播還原 (Rewind)**：單步 `120ms` 快速重播。
*   **演算法求解播放 (Algorithmic Solve)**：單步 `350ms` 中速動畫，以便玩家肉眼觀摩跟隨。
*   **鏡頭視角重設 (Reset View)**：`500ms` 平滑 Cubic Ease-Out 動畫。

### 6.2 效能優化規格
*   **動態解析度**：限制 `renderer.setPixelRatio` 最大為 `Math.min(window.devicePixelRatio, 2)`，防止在 4K 螢幕上渲染效能低落。
*   **靜態相機阻尼**：非互動狀態下無多餘運算；僅在拖曳及動畫插值不為 0 時更新矩陣，節省 GPU 消耗。

---

## 7. 已確認之決策與擴充規格

1.  **3D WebGL 技術選型**：採用 **Three.js** 庫，以便快速實現極致精美的導角方塊模型、陰影、高質感反光與極滑順的 3D 阻尼手感。
2.  **自動還原功能**：雙重支援！介面提供 **"倒退還原" (Rewind Solve)** 與 **"演算法求解" (Algorithmic Solve)** 兩個按鈕，滿足不同遊玩體驗。
3.  **WCA 公式記號顯示**：在畫面上方正中央設置精美毛玻璃顯示列，即時呈現當前打亂 WCA 公式，或是玩家當前轉動步數公式。
4.  **操作音效**：暫不實施。
5.  **CORS 繞過相容**：不使用 Javascript ES Modules (即無 `type="module"`)，所有 JavaScript 變數與函式都適度封裝於類別或全域物件（如 `window.RubiksCubeVisualizer`、`window.CubeSolver`），以便無伺服器環境直接雙擊執行。
