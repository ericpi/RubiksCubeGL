# 3D Rubik's Cube 規格與設計規劃書 (Spec)

本文件詳述基於純前端技術與 WebGL 的 3D 魔術方塊 (Rubik's Cube) 互動網頁程式設計規格。整體風格採用**極簡工業風 (Minimalist Industrial Style)**，結合精準的物理手感與高度可擴充的 API 介面。

---

## 1. 系統概述 & 設計哲學

### 1.1 設計哲學：極簡工業風 (Minimalist Industrial)
本專案不只是一個魔術方塊模擬器，更是一個互動視覺藝術品。我們拋棄傳統色彩飽和度過高、邊框粗糙的玩具質感，轉而採用**高質感工業美學**：
*   **深色背景與氛圍**：深沉、帶有微弱顆粒感或碳纖維質感的深灰背景 (`#0F0F12`)，搭配精緻的網格線 (Grid lines)，營造科技工坊氛圍。
*   **毛玻璃面板 (Glassmorphism)**：所有 UI 交互面板皆採用半透明磨砂玻璃質感，搭配細緻的極窄邊框與發光陰影。
*   **字體與排版**：採用等寬科技感字體（如 `Share Tech Mono` 或 `JetBrains Mono`），以俐落的資訊排版與線條按鈕取代繁雜的裝飾。
*   **精工模型**：方塊主體為帶有倒角 (Beveled Corners) 的啞光深炭黑結構 (`#1A1A1E`)，塊與塊之間留有極微小間隙 (`0.05` 單位)，使光影流動於縫隙中，突顯立體感。
*   **經典配色升級**：保留經典六色，但調整為微帶金屬感或高級粉質感的低飽和度高質感色系（如：安全橘、工業黃、鋼鐵藍等）。

### 1.2 技術選型
*   **核心 3D 繪圖**：HTML5 Canvas + WebGL (採用 **Three.js** 庫)。
*   **純前端架構**：不依賴任何後端服務，完全由瀏覽器端 JavaScript 進行運算與渲染。程式採用全域命名空間序列腳本載入，支援雙擊本地 `index.html` 以 `file://` 協議完全離線單機執行。
*   **動畫控制**：基於 `requestAnimationFrame` 與高階緩動函數 (Easing Functions) 實現平滑流暢的實時動畫。

---

## 2. 視覺規格 (Visual Specifications)

### 2.1 魔術方塊配色系統 (Classic Scheme - Industrialized)

| 面 (Face) | 預設方位 | 經典工業配色名稱 | 十六進位色碼 (HEX) | 質感描述 |
| :--- | :--- | :--- | :--- | :--- |
| **U (Up)** | 頂面 | 珍珠鋁白 (Aluminium White) | `#ECEFF1` | 帶微光澤的鋁白色，象徵機械冷冽感 |
| **D (Down)** | 底面 | 工業警示黃 (Signal Yellow) | `#FFD600` | 飽和度適中的安全黃色 |
| **F (Front)** | 前面 | 陽極氧化紅 (Anodized Red) | `#D50000` | 深邃且沉穩的金屬質紅色 |
| **B (Back)** | 後面 | 安全警示橘 (Safety Orange) | `#FF6D00` | 亮眼但不刺眼的工業安全橘 |
| **L (Left)** | 左面 | 鐵青綠 (Acid Green / Teal) | `#00E676` | 精密儀器般的螢光綠色 |
| **R (Right)** | 右面 | 鋼鐵深藍 (Steel Blue) | `#2979FF` | 科技感十足的亮鋼藍色 |
| **Core (Body)**| 內骨架 | 啞光碳黑 (Matte Carbon) | `#151518` | 霧面、不反光的深炭黑色塑膠骨架 |

### 2.2 視角與鏡頭規格
*   **視角模式**：**3D 等角投影 (Orthographic Projection)**。
*   **相機參數**：
    *   使用 `THREE.OrthographicCamera` 確保平行線不交會，呈現經典工程製圖的等角比例。
    *   **初始視角角度**：俯視角約 `35.264°` (Pitch = `Math.asin(1 / Math.sqrt(3))`)，水平旋轉角度為 `45°` (Yaw = `45°`)，此時魔術方塊的頂、前、右三面完美且對稱地展現。
*   **環境光源**：
    *   **主方向光 (Directional Light)**：由左上方照射，投射微弱軟陰影，增強塊體層次感。
    *   **補光 (Directional Light)**：由右下方與後方微弱補光，避免背光面全黑。
    *   **環境光 (Ambient Light)**：均勻弱光，維持暗部細節。

### 2.3 UI 介面設計 (Minimalist UI)
*   **佈局**：
    *   **中央區域**：滿版 WebGL 畫布，背景為深灰色漸層。
    *   **左上角資訊面板**：顯示當前計時器 (Timer) 與步數統計 (Move Count)。
    *   **上方資訊欄 (WCA Notation Overlay)**：在頂部中央以毛玻璃面板顯示**打亂公式**或**玩家的轉動序列**。這提供極佳的專業感，讓愛好者可以參照。
    *   **底部控制列**：
        *   "自動打亂" (Scramble)
        *   "倒退還原" (Rewind Solve) — 逆向重播剛才的打亂步驟。
        *   "演算法求解" (Algorithmic Solve) — 透過 JS 內部求解器計算任意混亂狀態下的還原序列並播放。
        *   "重設方塊" (Reset) — 瞬間還原。
        *   "視角還原" (Reset View) — 鏡頭回歸等角視圖。
*   **按鈕與字體樣式**：
    ```css
    font-family: 'Share Tech Mono', 'Courier New', monospace;
    background: rgba(25, 25, 30, 0.6);
    backdrop-filter: blur(12px);
    border: 1px solid rgba(255, 255, 255, 0.08);
    color: #E2E8F0;
    transition: all 0.3s ease;
    ```
    *   *Hover 效果*：按鈕邊框發光變白，背景微透白光，字體輕微發光 (text-shadow)。

---

## 3. 操作互動機制 (Interaction Mechanics)

為了「符合真實遊玩魔術方塊動作」，人機交互設計將分為**視角控制**與**方塊轉動**兩部分，兩者需無縫切換且防呆。

### 3.1 視角控制 (Camera View Control)
*   **觸發條件**：滑鼠左鍵（或單指觸控）在**畫面空白處**（未點擊到魔術方塊任何一塊）按住並拖曳。
*   **行為**：
    *   **旋轉視角 (Rotate Orbit)**：水平拖曳對應繞 Y 軸旋轉；垂直拖曳對應繞 X/Z 軸俯仰。
    *   提供**慣性阻尼 (Damping)**：釋放滑鼠後，視角應有平滑的減速效果，而非立刻停止，讓視覺感覺更流暢高級。
*   **視角遠近 (Zoom)**：
    *   滑鼠滾輪滾動，或雙指在觸控板/螢幕上進行上下拉動 (Pinch)。
    *   限制相機的縮放級距 (`zoomMin = 0.5`, `zoomMax = 2.0`)，防堵畫面被縮得太小或穿透方塊內部。

### 3.2 方塊層級旋轉 (Rubik's Cube Layer Rotation - Raycasting)
這是本程式最具挑戰性且直接影響「手感」的核心功能。必須精準判斷使用者的點選與滑動意圖。

```mermaid
graph TD
    A[滑鼠按下/觸控開始] --> B{是否點擊到方塊?}
    B -- 否 --> C[啟用 3D 視角旋轉模式]
    B -- 是 --> D[紀錄點選的 Cubie Index 與 Face Normal]
    D --> E[滑鼠移動/拖曳]
    E --> F{拖曳位移量是否超過閾值?}
    F -- 否 --> G[保持靜止 / 偵測微動]
    F -- 是 --> H[計算滑動向量與該面貼紙投影到螢幕的兩條切線向量]
    H --> I[選擇 dot product 絕對值最大的方向作為旋轉軸向]
    I --> J[鎖定該 Layer, 鎖定視角旋轉]
    J --> K[隨著滑動距離實時轉動該 Layer 角度]
    K --> L[滑鼠釋放/觸控結束]
    L --> M{旋轉角度是否超過 45 度?}
    M -- 是 --> N[平滑彈性補間 (Ease-out) 旋轉至 90 度 / 換算為方塊狀態更新]
    M -- 否 --> O[平滑彈回 (Bounce Back) 0 度]
    N --> P[釋放 Layer 鎖定, 恢復初始狀態]
    O --> P
```

#### 詳細運作邏輯與數學原理：
1.  **點選偵測 (Raycasting)**：
    *   當滑鼠在魔術方塊上按下，利用滑鼠之歸一化螢幕座標 (Normalized Device Coordinates, NDC) 向 3D 場景投射一射線 (Raycaster)。
    *   取得與射線相交的最近方塊塊體 (Cubie) 的 `Mesh`，以及相交的表面法向量 $\vec{n}$ (Face Normal)。
2.  **決定拖動方向與旋轉軸 (Drag Vector Projection)**：
    *   使用者開始拖曳時，計算螢幕上的移動向量 $\vec{d}_{screen}$。
    *   對於被點選的面，其在 3D 空間中可以觸發的旋轉方向只有兩種（例如點選頂面，只能繞 X 軸或 Z 軸旋轉，代表向左右或向上下拖動）。
    *   將這兩種可旋轉的 3D 切線向量投影到螢幕空間，得到兩個 2D 螢幕方向向量 $\vec{u}_{screen}$ 與 $\vec{v}_{screen}$。
    *   計算螢幕拖曳向量 $\vec{d}_{screen}$ 與這兩個投影向量的點積 (Dot Product)：
        $$\text{Score}_u = \vec{d}_{screen} \cdot \vec{u}_{screen}, \quad \text{Score}_v = \vec{d}_{screen} \cdot \vec{v}_{screen}$$
    *   絕對值較大者即為使用者意圖轉動的方向。
3.  **實時拖動與防呆**：
    *   一旦決定了旋轉方向，隨即**鎖定該特定 Layer** 的旋轉軸。
    *   後續的拖曳距離會直接線性映射至該 Layer 的旋轉角度 $\theta$ (限制在 $-90^\circ$ 至 $+90^\circ$ 之間)。
    *   在此期間，**禁止視角旋轉**，確保操作精準。
4.  **釋放與對齊 (Snapping & Physics)**：
    *   使用者釋放滑鼠時：
        *   若角度 $|\theta| \ge 45^\circ$，執行補間動畫平滑旋轉至 $90^\circ$ 或 $-90^\circ$。完成後更新內部魔術方塊狀態矩陣。
        *   若角度 $|\theta| < 45^\circ$，執行彈回動畫平滑回歸至 $0^\circ$。
    *   使用具有真實阻尼感的動畫曲線（如 **Elastic Ease-Out** 或 **Cubic Ease-Out**），展現真實魔術方塊轉動到位時的機械反饋感。

---

## 4. Javascript 呼叫介面與模組設計 (API Specifications)

為了讓本系統能夠輕易被其他頁面導入，程式將以一個獨立的 ES6 Class 進行封裝，並提供完整的初始化與操作介面。

### 4.1 引入與初始化 API

程式採用全域掛載方式，確保在本地檔案協議下正常運作，不需使用 ES 模組的 `import`，避免瀏覽器 CORS 封鎖：

```html
<!-- 依序載入腳本 -->
<script src="cube-solver.js"></script>
<script src="rubiks-cube-visualizer.js"></script>
```

```javascript
// 尋找要嵌入的 Container
const container = document.getElementById('cube-container');

// 直接從全域命名空間 (window) 初始化方塊實例
const cube = new window.RubiksCubeVisualizer(container, {
  size: 3,                 // 方塊階數 (3x3x3)
  theme: 'industrial-dark',// 主題風格
  speed: 1.0,              // 全域動畫速度係數
  interactive: true,       // 是否啟用滑鼠/觸控手勢操作
  showUI: true             // 是否渲染內建的毛玻璃控制面板
});
```

### 4.2 對外方法 (Public Methods)

*   **`cube.scramble(steps = 20, callback = null)`**：自動打亂方塊。以高幀率動畫連續轉動，呈現快速打亂視覺效果，並記錄打亂步驟供倒退還原使用。
*   **`cube.reset()`**：瞬間重設方塊至完全還原狀態，不播放動畫，並清除所有轉動與打亂紀錄。
*   **`cube.solveRewind(callback = null)`**：倒退重播還原。逆向播放剛才打亂的步驟動畫，快速且平滑。
*   **`cube.solveAlgorithmic(callback = null)`**：演算法求解還原。使用內建的輕量化層先法 (LBL) 解法引擎，分析當前任何混亂狀態，計算出一條最優/標準解法路徑，並逐步播放旋轉動畫。
*   **`cube.applyMoves(movesString, callback = null)`**：執行一連串標準 WCA 公式轉動（如 `"R U R' U' F'"`），並依序播放動畫。
*   **`cube.rotateSlice(axis, layer, angle, duration = 300)`**：程式化旋轉特定的層。
*   **`cube.getState()`**：獲取方塊當前 6 個面、共 54 張貼紙的當前狀態，便於儲存進度或與求解器對接。
*   **`cube.setState(state)`**：手動載入特定狀態，瞬間更新 3D 畫面。
*   **`cube.resetView()`**：鏡頭以平滑補間動畫彈回初始的 $45^\circ / 35.264^\circ$ 等角視角。
*   **`cube.destroy()`**：清空 Canvas、卸載所有事件監聽器，釋放 WebGL 記憶體。

### 4.3 事件監聽 API (Event System)
```javascript
cube.on('moveStart', (event) => {
  console.log('轉動開始:', event.notation);
});

cube.on('moveComplete', (event) => {
  console.log('當前總步數:', event.totalMoves);
});

cube.on('solved', () => {
  alert('魔術方塊已成功還原！');
});

cube.on('stateChange', (state) => {
  saveGameProgress(state);
});
```

---

## 5. 真實物理與動畫規格 (Physics & Animation Details)

*   **極速打亂 (Quick Scramble Animation)**：
    *   打亂與倒退播放時，單步轉動的動畫時長縮短至 `100ms`，且前一步尚未完全定格時，下一步便可帶有柔和的轉向連帶性，營造出高速流暢旋轉的視覺張力。
*   **旋轉慣性與物理碰撞感**：
    *   方塊轉動到 `90` 度定格時，帶有極微幅的**彈性超越 (Overshoot)** 再回歸（Elastic / Back Easing 效果），可產生真實彈簧結構碰撞的精緻感。
*   **音效回饋**：
    *   *已確認決策*：目前暫不加入音效功能，確保操作專注與代碼簡約。

---

## 6. 已確認之決策事項 (Confirmed Decisions)

1.  **3D WebGL 技術選型**：採用 **Three.js** 庫，以便快速實現極致精美的導角方塊模型、陰影、高質感反光與極滑順的 3D 阻尼手感。
2.  **自動還原功能**：雙重支援！介面提供 **"倒退還原" (Rewind Solve)** 與 **"演算法求解" (Algorithmic Solve)** 兩個按鈕，滿足不同遊玩體驗。
3.  **WCA 公式記號顯示**：在畫面上方正中央設置精美毛玻璃顯示列，即時呈現當前打亂 WCA 公式，或是玩家當前轉動步數公式。
4.  **操作音效**：暫不實施。
