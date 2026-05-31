# RubiksCubeGL

[English](README.md) | [繁體中文](README_zh.md)

An exquisite, high-fidelity 3D WebGL Rubik's Cube simulator and solver featuring a sleek **Minimalist Industrial** design aesthetic.

Built entirely on client-side web technologies, this simulator uses Three.js for 3D rendering and achieves product-grade excellence in design, interaction physics, and mathematical solving.

---

## 🚀 Key Features

### 1. Minimalist Industrial Aesthetic
*   **Dark Workshop Ambiance**: A deep charcoal gradient background adorned with high-precision technical grid lines and dynamic glowing orbs (`backdrop-filter`) to establish a premium workshop environment.
*   **Frosted Glass UI (Glassmorphism)**: All control panels use glassmorphic layers with high-blur backdrops, ultra-thin borders, and neon indicators for a clean, modern aesthetic.
*   **Precision Core Geometry**: Individual cubie frames are finished in matte carbon black (`#151518`) with beveled edges and tiny spacing (`0.03` units) to let lights and shadows filter through the slices.
*   **Industrial Classic Palette**: Upgraded classic 6-color stickers with high-end, powder-matte finishes (Aluminium White, Signal Yellow, Anodized Red, Safety Orange, Tech Teal Green, Steel Blue).

### 2. Advanced Vector Drag Physics & Interaction
*   **Damped Camera Orbit**: Drag on empty space to rotate the viewpoint smoothly with inertia and damping. Scroll mousewheel or pinch touch surfaces to zoom with strict boundary controls.
*   **Projected Raycast Dragging**: Click a sticker to cast a ray and lock the layer. As you move, the cursor's 2D screen coordinate delta is compared against projected 3D tangent vectors on the fly, locking the correct slice axis regardless of the current camera angle.
*   **Elastic Snapping**: Releasing a slice snap-aligns it to the nearest $90^\circ$ step. A rotation $\ge 45^\circ$ completes the turn with a fluid spring-back overshoot, while an angle $< 45^\circ$ bounces back to its original state.
*   **WCA Notation Status Bar**: A top central glassmorphic overlay displays dynamic scramble sequences or live player turns in official WCA notations (e.g. `R U2 L' D F2`).

### 3. Dual Solver Heuristic Engines
*   **Rewind Solve**: Automatically reverses the scramble steps in history with a swift, high-speed reverse animation.
*   **Algorithmic Solve**: Runs a fully self-contained Layer-by-Layer (LBL) mathematical solver in client-side JavaScript. It analyzes any scrambled state, computes a standard WCA solution path, and executes animations sequentially.

### 4. Direct Double-Click Offline Execution (`file://` Protocol)
*   **CORS-Bypass Architecture**: The application codebase has been refactored to use sequential global-scope loading rather than ES modules.
*   **Zero Server Setup**: Open and run the entire 3D interactive simulator instantly by double-clicking `index.html` in your Finder. No local server needed.

---

## 📂 File Structure

*   `index.html`: The HTML skeleton containing the canvas containers, glass overlays, and control panels.
*   `index.css`: Styling for grid systems, glassmorphism filters, neon glow elements, and hover animations.
*   `rubiks-cube-visualizer.js`: Core 3D visualizer class. Sets up Three.js renders, handles raycasting, vector projections, and snapping physics.
*   `cube-solver.js`: Standard deterministic LBL cube solver mapping the 54 facelets and outputting WCA moves.
*   `app.js`: High-precision timers, move counter updates, and control button listeners.
*   `spec.md`: Detailed functional design specifications and core mathematical formulas.

---

## 🎮 Play Control Manual

*   **Orbit Camera**: Drag left-click (or touch move) on the **empty background space**.
*   **Zoom In/Out**: Rotate the mouse wheel, or slide two fingers up/down on your touchpad.
*   **Rotate Slices**: Click on a sticker and **drag in your desired direction**.
*   **Scramble (`AUTO_SCRAMBLE`)**: Rapidly spins the cube using 20 randomized WCA moves, populating the top status bar.
*   **Rewind Solve (`REWIND_SOLVE`)**: Animates the reverse sequence of the scramble moves to solve the cube.
*   **Algorithmic Solve (`ALGORITHMIC_SOLVE`)**: Solves the cube from *any* scrambled state using our LBL solver engine.
*   **Reset State (`RESET_STATE`)**: Instantly resets the cube to the solved state without animations.
*   **Align View (`ALIGN_VIEW`)**: Smoothly animates the camera viewport back to the golden isometric viewpoint.

---

## 🔌 Developer Integration Guide

👉 **Live Demo**: [Embeddable Visualizer Demo](https://ericpi.github.io/RubiksCubeGL/index_embed.html)

Developers can embed the 3D Rubik's Cube into any custom parent element by loading the scripts sequentially:

```html
<!-- 1. Define Container -->
<div id="cube-container" style="width: 500px; height: 500px;"></div>

<!-- 2. Load Three.js and Local Heuristics -->
<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
<script src="cube-solver.js"></script>
<script src="rubiks-cube-visualizer.js"></script>

<!-- 3. Instantiate Visualizer from Global Namespace -->
<script>
  const container = document.getElementById('cube-container');
  const cube = new window.RubiksCubeVisualizer(container, {
    theme: 'industrial-dark',
    interactive: true
  });

  // Programmatic turns
  cube.scramble(20);

  // Bind custom events
  cube.on('solved', () => {
    alert('Cube fully solved!');
  });
</script>
```

---

## 📄 License

This project is open-sourced under the [MIT License](LICENSE).