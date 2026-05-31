# RubiksCubeGL

[English](README.md) | [繁體中文](README_zh.md)

一個精緻、流暢且具備「極簡工業美學（Minimalist Industrial Style）」的高質感 3D WebGL 魔術方塊模擬器與求解器。

本系統基於純前端技術構建，採用 Three.js 進行 3D 渲染，並在設計、物理手感與還原演算法上皆達到極致的產品級品質。

---

## 🚀 核心特點

### 1. 極簡工業美學 (Minimalist Industrial Aesthetic)
*   **深色儀表板氛圍**：背景採用深灰色漸層配以精密科技網格線，並襯以動態霓虹漸層光暈 (Glow Orbs)，充滿科技工坊質感。
*   **毛玻璃面板 (Glassmorphism)**：UI 介面均採用毛玻璃特效，搭配細緻的極窄邊框與發光陰影，給人高階視覺享受。
*   **精工方塊模型**：方塊主體採用帶有精細倒角 (Beveled Corners) 的啞光深炭黑結構 (`#151518`)，方塊間留有極微小間隙 (`0.03` 單位)，光影能自然流動於縫隙中。
*   **低飽和經典配色**：方塊六面採用重新調校、飽和度適中的高質感經典配色（珍珠鋁白、信號警示黃、陽極氧化紅、安全防護橘、精密儀器綠、科技亮鋼藍）。

### 2. 精準物理互動與拖曳手感 (Advanced Vector Interaction)
*   **視角控制 (Camera Damping)**：在空白處拖曳可旋轉 3D 視角，放開滑鼠時具有流暢的慣性減速（阻尼衰減）手感；滾動輪或手勢捏合可控制視角縮放（備有邊界防穿透保護）。
*   **射線碰撞轉動 (Raycast Slice Dragging)**：點擊方塊表面任意貼紙並拖曳，系統會將使用者的 2D 螢幕拖曳向量投影到 3D 空間中，精確判定使用者意圖轉動的切線軸心，不受相機旋轉或縮放影響。
*   **彈性對齊 (Elastic Snapping)**：拖曳層釋放時，若轉動大於 $45^\circ$ 會自動以帶有超越 (Overshoot) 彈回的流暢動畫對齊至 $90^\circ$；小於 $45^\circ$ 則會自動彈回原位。
*   **WCA 公式記號頂部欄**：在上方正中央以精緻的毛玻璃列，即時呈現標準 WCA 公式（如 `U R2 F L' D...`），記錄自動打亂步驟或玩家手動旋轉歷程。

### 3. 雙重還原模式 (Dual Solver Modes)
*   **倒退還原 (Rewind Solve)**：自動將刚才打亂的 WCA 步驟完全逆向快速重播，流暢自然。
*   **演算法實時求解 (Algorithmic Solve)**：內建一個完全獨立的 **LBL (Layer-by-Layer) 層先解法數學引擎**。不論方塊被轉得如何混亂，皆可在瀏覽器端即時分析 54 面片，計算出標準的還原步驟公式，並依序播放轉動動畫解開。

### 4. 單機雙擊離線執行 (file:// Protocol Ready)
*   **免除 CORS 封鎖**：本專案程式碼已全面重構為傳統序列載入，避開了瀏覽器對本地 ES 模組的同源政策安全限制。
*   **零安裝**：無需安裝任何伺服器，直接在 Mac Finder 中雙擊 `index.html` 即可完全離線單機執行所有 WebGL 功能。

---

## 📂 檔案結構

*   `index.html`：網頁骨架，提供 3D Canvas 容器與毛玻璃控制介面。
*   `index.css`：佈局、網格氛圍與高質感工業風玻璃效果樣式表。
*   `rubiks-cube-visualizer.js`：核心 3D WebGL 視覺化類別，處理渲染、相機、射線碰撞與旋轉動畫。
*   `cube-solver.js`：魔術方塊狀態對照及層先法解法引擎。
*   `app.js`：連接 UI 控制項、統計步數與高精度計時器的膠水層。
*   `spec.md`：本專案之詳細設計與互動數學公式規格書。

---

## 🎮 玩家操作指南

*   **旋轉視角**：在畫面**空白處**按住滑鼠左鍵並拖曳。
*   **調整遠近**：使用滑鼠滾輪滾動，或在觸控板上雙指上下拉動。
*   **轉動方塊**：在方塊貼紙上按住左鍵並**朝特定方向拖曳**，即可轉動對應層。
*   **自動打亂 (`AUTO_SCRAMBLE`)**：自動以極快速度旋轉打亂方塊，並產生打亂公式。
*   **倒退還原 (`REWIND_SOLVE`)**：逆向重播剛才的打亂動畫還原方塊。
*   **演算法求解 (`ALGORITHMIC_SOLVE`)**：實時分析當前狀態，給出解法公式並自動動畫還原。
*   **重設方塊 (`RESET_STATE`)**：瞬間將方塊重置回初始完好狀態。
*   **視角回正 (`ALIGN_VIEW`)**：使鏡頭平滑彈回初始的 isometric 等角黃金視角。

---

## 🔌 開發者導入指南 (Developer API)

👉 **線上展示**: [嵌入式視覺化效果 Demo 連結](https://ericpi.github.io/RubiksCubeGL/index_embed.html)

本系統封裝為全域 Class，外部頁面只需依序導入 JS 檔案，即可在任意容器中輕鬆渲染 3D 魔術方塊：

```html
<!-- 1. 準備容器 -->
<div id="cube-container" style="width: 500px; height: 500px;"></div>

<!-- 2. 導入相依腳本 -->
<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
<script src="cube-solver.js"></script>
<script src="rubiks-cube-visualizer.js"></script>

<!-- 3. 初始化實例 -->
<script>
  const container = document.getElementById('cube-container');
  const cube = new window.RubiksCubeVisualizer(container, {
    theme: 'industrial-dark',
    interactive: true
  });

  // 調用打亂
  cube.scramble(20);

  // 監聽還原成功事件
  cube.on('solved', () => {
    alert('還原成功！');
  });
</script>
```

---

## 📄 開源條款

本專案採用 [MIT License](LICENSE) 進行開源，歡迎自由使用與擴充。
