/**
 * rubiks-cube-visualizer.js
 * Core WebGL 3D Rubik's Cube simulation using Three.js.
 * Handles rendering, camera orbit damping, touch/mouse slice dragging, snapping,
 * and maintains a clean public API and event dispatching.
 */

import { CubeSolver } from './cube-solver.js';

export class RubiksCubeVisualizer {
  constructor(container, options = {}) {
    this.container = container;
    this.options = Object.assign({
      size: 3,
      theme: 'industrial-dark',
      speed: 1.0,
      interactive: true,
      showUI: true
    }, options);

    // Core variables
    this.cubiesList = [];
    this.stickersList = [];
    this.animationQueue = [];
    this.isAnimating = false;
    this.events = {};
    
    // Scramble history for Rewind Solve
    this.scrambleHistory = [];
    this.movesCount = 0;

    // Camera view targets (Isometric initial angle)
    this.targetYaw = Math.PI / 4;       // 45 degrees
    this.targetPitch = 0.61547;        // ~35.264 degrees (Math.asin(1 / Math.sqrt(3)))
    this.currentYaw = this.targetYaw;
    this.currentPitch = this.targetPitch;
    this.zoomTarget = 1.0;
    this.zoomCurrent = 1.0;

    // Interaction states
    this.isMouseDown = false;
    this.isDraggingSticker = false;
    this.isRotatingSlice = false;
    this.isOrbitingCamera = false;
    
    this.mouse = new THREE.Vector2();
    this.startMousePos = new THREE.Vector2();
    this.selectedScreenVector = new THREE.Vector2();
    
    this.clickedSticker = null;
    this.clickedCubie = null;
    this.clickedWorldNormal = null;
    this.activeAxis = null;
    this.activeLayer = 0;
    this.activeCubies = [];
    this.pivot = null;
    
    this.spacing = 1.03; // Tiny gap (0.03 units) for sharp silhouette

    // Palette tokens
    this.colors = {
      U: 0xF8FAFC, // White (Aluminium)
      D: 0xFFD600, // Yellow (Signal Yellow)
      F: 0xD50000, // Red (Anodized Red)
      B: 0xFF6D00, // Orange (Safety Orange)
      L: 0x00E676, // Green (Teal/Acid)
      R: 0x2979FF, // Blue (Steel Blue)
      core: 0x151518 // Carbon grey body
    };

    // Initialize 3D world
    this._initThree();
    this._createLights();
    this._createCube();
    this._bindEvents();
    this._animate();
  }

  // ==========================================================================
  // Three.js Environment Setup & Geometry Creation
  // ==========================================================================
  
  _initThree() {
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;

    // Orthographic camera for engineered isometric perspective
    const aspect = width / height;
    const d = 5;
    this.camera = new THREE.OrthographicCamera(-d * aspect, d * aspect, d, -d, 1, 1000);
    this.camera.position.set(12, 12, 12);
    this.camera.lookAt(new THREE.Vector3(0, 0, 0));

    // Scene
    this.scene = new THREE.Scene();

    // WebGL Renderer with antialiasing and shadow support
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Inject canvas into container
    this.container.innerHTML = '';
    this.container.appendChild(this.renderer.domElement);

    // Root Group for Rubik's cube, rotated dynamically
    this.cubeGroup = new THREE.Group();
    this.scene.add(this.cubeGroup);
    
    // Apply initial isometric rotations to the cube group
    this.cubeGroup.rotation.y = this.currentYaw;
    this.cubeGroup.rotation.x = this.currentPitch;
  }

  _createLights() {
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
    this.scene.add(ambientLight);

    // High quality directional light to cast shadows
    const dirLight1 = new THREE.DirectionalLight(0xffffff, 0.7);
    dirLight1.position.set(10, 18, 12);
    dirLight1.castShadow = true;
    dirLight1.shadow.mapSize.width = 1024;
    dirLight1.shadow.mapSize.height = 1024;
    dirLight1.shadow.camera.near = 0.5;
    dirLight1.shadow.camera.far = 40;
    const d = 6;
    dirLight1.shadow.camera.left = -d;
    dirLight1.shadow.camera.right = d;
    dirLight1.shadow.camera.top = d;
    dirLight1.shadow.camera.bottom = -d;
    dirLight1.shadow.bias = -0.0005;
    this.scene.add(dirLight1);

    // Weak backlight to keep back faces readable
    const dirLight2 = new THREE.DirectionalLight(0xffffff, 0.25);
    dirLight2.position.set(-10, -5, -12);
    this.scene.add(dirLight2);
  }

  // Generates rounded beveled extrusions for stickers
  _createStickerGeometry(width, radius, depth) {
    const shape = new THREE.Shape();
    const w = width / 2;
    const r = radius;

    shape.moveTo(-w + r, -w);
    shape.lineTo(w - r, -w);
    shape.quadraticCurveTo(w, -w, w, -w + r);
    shape.lineTo(w, w - r);
    shape.quadraticCurveTo(w, w, w - r, w);
    shape.lineTo(-w + r, w);
    shape.quadraticCurveTo(-w, w, -w, w - r);
    shape.lineTo(-w, -w + r);
    shape.quadraticCurveTo(-w, -w, -w + r, -w);

    const extrudeSettings = {
      depth: depth,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.008,
      bevelThickness: 0.008,
      curveSegments: 8
    };

    const geo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
    geo.center();
    return geo;
  }

  _createCube() {
    const s = this.spacing;
    
    // Core Matte black Cubie Base Geometry
    const cubieGeo = new THREE.BoxGeometry(0.97, 0.97, 0.97);
    const cubieMat = new THREE.MeshStandardMaterial({
      color: this.colors.core,
      roughness: 0.8,
      metalness: 0.25
    });

    // Sticker Beveled Geometry
    const stickerGeo = this._createStickerGeometry(0.78, 0.08, 0.015);

    // Build the 3x3x3 grid
    for (let x = -1; x <= 1; x++) {
      for (let y = -1; y <= 1; y++) {
        for (let z = -1; z <= 1; z++) {
          // Skip the absolute center interior cubie
          if (x === 0 && y === 0 && z === 0) continue;

          // Create base cubie mesh
          const cubie = new THREE.Mesh(cubieGeo, cubieMat);
          cubie.position.set(x * s, y * s, z * s);
          cubie.castShadow = true;
          cubie.receiveShadow = true;

          // Store logical starting coordinates
          cubie.userData = {
            initialCoords: { x, y, z },
            currentCoords: { x, y, z }
          };

          // Attach outer face stickers
          this._addStickers(cubie, x, y, z, stickerGeo);

          this.cubeGroup.add(cubie);
          this.cubiesList.push(cubie);
        }
      }
    }
  }

  _addStickers(cubie, x, y, z, stickerGeo) {
    const offset = 0.49; // Offset from cubie center to sit flat on outer face

    const createStickerMesh = (color, name, localNormal) => {
      const mat = new THREE.MeshStandardMaterial({
        color: color,
        roughness: 0.15,
        metalness: 0.1,
        emissive: color,
        emissiveIntensity: 0.06 // Slight glow for high tech pop
      });
      const mesh = new THREE.Mesh(stickerGeo, mat);
      mesh.castShadow = false;
      mesh.receiveShadow = true;
      mesh.userData = { 
        faceName: name,
        localNormal: localNormal,
        initialColor: name // Keeps original face identity: 'U', 'D', etc.
      };
      this.stickersList.push(mesh);
      cubie.add(mesh);
      return mesh;
    };

    // U Face (Top, y = 1) -> White
    if (y === 1) {
      const s = createStickerMesh(this.colors.U, 'U', new THREE.Vector3(0, 1, 0));
      s.position.y = offset;
      s.rotation.x = -Math.PI / 2;
    }
    // D Face (Bottom, y = -1) -> Yellow
    if (y === -1) {
      const s = createStickerMesh(this.colors.D, 'D', new THREE.Vector3(0, -1, 0));
      s.position.y = -offset;
      s.rotation.x = Math.PI / 2;
    }
    // R Face (Right, x = 1) -> Blue
    if (x === 1) {
      const s = createStickerMesh(this.colors.R, 'R', new THREE.Vector3(1, 0, 0));
      s.position.x = offset;
      s.rotation.y = Math.PI / 2;
    }
    // L Face (Left, x = -1) -> Green
    if (x === -1) {
      const s = createStickerMesh(this.colors.L, 'L', new THREE.Vector3(-1, 0, 0));
      s.position.x = -offset;
      s.rotation.y = -Math.PI / 2;
    }
    // F Face (Front, z = 1) -> Red
    if (z === 1) {
      const s = createStickerMesh(this.colors.F, 'F', new THREE.Vector3(0, 0, 1));
      s.position.z = offset;
    }
    // B Face (Back, z = -1) -> Orange
    if (z === -1) {
      const s = createStickerMesh(this.colors.B, 'B', new THREE.Vector3(0, 0, -1));
      s.position.z = -offset;
      s.rotation.y = Math.PI;
    }
  }

  // ==========================================================================
  // Interactions & Input Handling (Phase 4)
  // ==========================================================================

  _bindEvents() {
    const el = this.renderer.domElement;

    // Mouse Listeners
    el.addEventListener('mousedown', (e) => this._onInputStart(e.clientX, e.clientY));
    window.addEventListener('mousemove', (e) => this._onInputMove(e.clientX, e.clientY));
    window.addEventListener('mouseup', () => this._onInputEnd());
    el.addEventListener('wheel', (e) => this._onWheel(e), { passive: false });

    // Touch Listeners
    el.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) {
        this._onInputStart(e.touches[0].clientX, e.touches[0].clientY);
      } else if (e.touches.length === 2) {
        // Pinch zoom helper
        this.touchStartDist = this._getTouchDist(e);
      }
    }, { passive: true });

    window.addEventListener('touchmove', (e) => {
      if (e.touches.length === 1) {
        this._onInputMove(e.touches[0].clientX, e.touches[0].clientY);
      } else if (e.touches.length === 2 && this.touchStartDist) {
        const dist = this._getTouchDist(e);
        const delta = (dist - this.touchStartDist) * 0.01;
        this.zoomTarget = Math.max(0.65, Math.min(1.7, this.zoomTarget + delta));
        this.touchStartDist = dist;
      }
    }, { passive: true });

    window.addEventListener('touchend', () => {
      this._onInputEnd();
      this.touchStartDist = null;
    });

    // Handle container resize
    window.addEventListener('resize', () => this._onResize());
  }

  _getTouchDist(e) {
    const dx = e.touches[0].clientX - e.touches[1].clientX;
    const dy = e.touches[0].clientY - e.touches[1].clientY;
    return Math.sqrt(dx * dx + dy * dy);
  }

  _onResize() {
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    this.renderer.setSize(width, height);
    
    const aspect = width / height;
    const d = 5;
    this.camera.left = -d * aspect;
    this.camera.right = d * aspect;
    this.camera.top = d;
    this.camera.bottom = -d;
    this.camera.updateProjectionMatrix();
  }

  _onWheel(e) {
    e.preventDefault();
    // Scroll adjusts zoom level
    const zoomDelta = e.deltaY * -0.0012;
    this.zoomTarget = Math.max(0.65, Math.min(1.7, this.zoomTarget + zoomDelta));
  }

  _onInputStart(clientX, clientY) {
    if (this.isAnimating) return; // Ignore drag interaction during auto-animation
    this.isMouseDown = true;
    
    // Save normalized coordinates
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    
    this.startMousePos.copy(this.mouse);

    // Cast a ray to see if user clicked a sticker
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(this.mouse, this.camera);
    
    // Test intersections with our flat stickers list
    const intersects = raycaster.intersectObjects(this.stickersList);

    if (intersects.length > 0) {
      // Clicked on a sticker! Prepare slice rotation
      this.clickedSticker = intersects[0].object;
      this.clickedCubie = this.clickedSticker.parent;
      this.isDraggingSticker = true;
      
      // Calculate world normal of clicked sticker
      const localNormal = this.clickedSticker.userData.localNormal;
      this.clickedWorldNormal = localNormal.clone().applyQuaternion(this.clickedCubie.quaternion).normalize();
    } else {
      // Clicked empty space! Orbit camera mode
      this.isOrbitingCamera = true;
      this.lastScreenX = clientX;
      this.lastScreenY = clientY;
    }
  }

  _onInputMove(clientX, clientY) {
    if (!this.isMouseDown) return;

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    const deltaMouse = new THREE.Vector2().subVectors(this.mouse, this.startMousePos);

    if (this.isOrbitingCamera) {
      // Orbiting Camera Mode
      const dx = clientX - this.lastScreenX;
      const dy = clientY - this.lastScreenY;
      
      this.targetYaw += dx * 0.008;
      this.targetPitch = Math.max(-Math.PI / 2.2, Math.min(Math.PI / 2.2, this.targetPitch + dy * 0.008));
      
      this.lastScreenX = clientX;
      this.lastScreenY = clientY;
    } 
    else if (this.isDraggingSticker) {
      // Initial sticker drag, determine which direction they are swiping
      if (deltaMouse.length() > 0.03) {
        this._determineRotationAxis(deltaMouse);
      }
    } 
    else if (this.isRotatingSlice) {
      // Active slice dragging: project active drag offset to compute angle
      const proj = deltaMouse.dot(this.selectedScreenVector);
      const sensitivity = 2.4; // Tactile drag scale factor
      const angle = proj * sensitivity;
      
      // Rotate active pivot group (clamped to +/- 90 degrees)
      const clampedAngle = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, angle));
      this.pivot.rotation[this.activeAxisName] = clampedAngle;
    }
  }

  _determineRotationAxis(deltaMouse) {
    // 3D Normal of clicked face
    const norm = this.clickedWorldNormal;
    
    // Candidate 3D tangent directions on the face
    let tangents = [];
    if (Math.abs(norm.y) > 0.8) {
      // UP/DOWN face: tangents along X and Z
      tangents = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1)];
    } else if (Math.abs(norm.x) > 0.8) {
      // LEFT/RIGHT face: tangents along Y and Z
      tangents = [new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)];
    } else {
      // FRONT/BACK face: tangents along X and Y
      tangents = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0)];
    }

    // Project these 3D tangents into 2D Screen space
    const pStart = new THREE.Vector3(0, 0, 0).project(this.camera);
    
    // Rotate candidates to match the active visual rotation of the Rubik's cube
    const wT1 = tangents[0].clone().applyQuaternion(this.cubeGroup.quaternion);
    const wT2 = tangents[1].clone().applyQuaternion(this.cubeGroup.quaternion);

    const pEnd1 = wT1.project(this.camera);
    const pEnd2 = wT2.project(this.camera);

    const screenT1 = new THREE.Vector2(pEnd1.x - pStart.x, pEnd1.y - pStart.y).normalize();
    const screenT2 = new THREE.Vector2(pEnd2.x - pStart.x, pEnd2.y - pStart.y).normalize();

    // Dot product to see which screen tangent matches user swipe direction
    const dot1 = deltaMouse.dot(screenT1);
    const dot2 = deltaMouse.dot(screenT2);

    let chosenTangent = null;
    if (Math.abs(dot1) > Math.abs(dot2)) {
      chosenTangent = tangents[0];
      this.selectedScreenVector.copy(screenT1);
    } else {
      chosenTangent = tangents[1];
      this.selectedScreenVector.copy(screenT2);
    }

    // The rotation axis is the cross product of face normal and chosen swipe tangent!
    const rotAxis = new THREE.Vector3().crossVectors(norm, chosenTangent).normalize();
    
    // Map rotAxis to dominant grid dimension
    let axisName = 'x';
    let axisVec = new THREE.Vector3(1, 0, 0);
    if (Math.abs(rotAxis.y) > 0.8) {
      axisName = 'y';
      axisVec = new THREE.Vector3(0, 1, 0);
    } else if (Math.abs(rotAxis.z) > 0.8) {
      axisName = 'z';
      axisVec = new THREE.Vector3(0, 0, 1);
    }

    // Determine slice layer coordinate index (-1, 0, or 1)
    const layer = Math.round(this.clickedCubie.position.dot(axisVec) / this.spacing);

    // Lock in and activate slice rotation mode
    this.isDraggingSticker = false;
    this.isRotatingSlice = true;
    
    this.activeAxisVec = axisVec;
    this.activeAxisName = axisName;
    this.activeLayer = layer;

    // Filter relevant cubies currently in this 3D slice layer
    this.activeCubies = this.cubiesList.filter(c => {
      const p = c.position.dot(axisVec) / this.spacing;
      return Math.round(p) === layer;
    });

    // Create temporary pivot parent group
    this.pivot = new THREE.Group();
    this.cubeGroup.add(this.pivot);
    for (const c of this.activeCubies) {
      this.pivot.attach(c);
    }
  }

  _onInputEnd() {
    this.isMouseDown = false;
    this.isOrbitingCamera = false;
    this.isDraggingSticker = false;

    if (this.isRotatingSlice) {
      this.isRotatingSlice = false;
      this.isAnimating = true; // Lock interaction during snapping animation
      
      const angle = this.pivot.rotation[this.activeAxisName];
      let targetAngle = 0;
      
      // Over 45 degrees snaps to 90 degrees
      if (Math.abs(angle) >= 0.785) {
        targetAngle = (Math.PI / 2) * Math.sign(angle);
      }

      // Smoothly snap to target with overshoot bounce
      this._snapSliceTo(targetAngle);
    }
  }

  _snapSliceTo(targetAngle) {
    const startAngle = this.pivot.rotation[this.activeAxisName];
    const duration = 280; // snapping transition duration
    const startTime = performance.now();

    // Snap Animation Loop
    const animateSnap = (now) => {
      const elapsed = now - startTime;
      const t = Math.min(elapsed / duration, 1.0);

      // Back ease-out overshoot easing formula (premium spring hand feel)
      const c3 = 1.70158;
      const easeOutBack = 1 + c3 * Math.pow(t - 1, 3) + (c3 - 0.5) * Math.pow(t - 1, 2); // custom formula
      // Safe cubic ease out
      const easeOutCubic = 1 - Math.pow(1 - t, 3);
      const val = startAngle + (targetAngle - startAngle) * easeOutCubic;

      this.pivot.rotation[this.activeAxisName] = val;

      if (t < 1.0) {
        requestAnimationFrame(animateSnap);
      } else {
        // Snap complete! Clean up Pivot and update states
        this.pivot.rotation[this.activeAxisName] = targetAngle;
        
        // Return cubies from pivot back to root cube group
        for (const c of this.activeCubies) {
          c.updateMatrixWorld();
          this.cubeGroup.attach(c);
        }
        this.cubeGroup.remove(this.pivot);
        this.pivot = null;

        // If targetAngle is not 0, a rotation actually completed! Update state and dispatch
        if (targetAngle !== 0) {
          // Re-round and update logical coordinates of rotated cubies
          for (const c of this.activeCubies) {
            c.userData.currentCoords.x = Math.round(c.position.x / this.spacing);
            c.userData.currentCoords.y = Math.round(c.position.y / this.spacing);
            c.userData.currentCoords.z = Math.round(c.position.z / this.spacing);
          }

          // Record step notation and trigger event
          const moveNotation = this._getWcaNotation(this.activeAxisName, this.activeLayer, targetAngle);
          this.movesCount++;
          
          this._dispatch('moveComplete', { 
            notation: moveNotation, 
            totalMoves: this.movesCount 
          });

          // Check if solved
          this._checkSolveState();
        }

        this.isAnimating = false; // Release input lock
      }
    };

    requestAnimationFrame(animateSnap);
  }

  // Translates pivot axis, layer coordinate, and snap angle to standard WCA notation
  _getWcaNotation(axis, layer, angle) {
    // Standard layers clockwise mapping
    let char = '';
    const isClockwise = angle < 0; // Depends on axis normal viewpoint projection
    
    if (axis === 'x') {
      if (layer === 1) char = 'R';
      else if (layer === -1) char = 'L';
      else char = 'M';
    } else if (axis === 'y') {
      if (layer === 1) char = 'U';
      else if (layer === -1) char = 'D';
      else char = 'E';
    } else if (axis === 'z') {
      if (layer === 1) char = 'F';
      else if (layer === -1) char = 'B';
      else char = 'S';
    }

    // Determine direction modifier: ' or 2 or empty
    const mod = isClockwise ? "'" : ''; // Simplified clockwise orientation guess
    return char + mod;
  }

  // ==========================================================================
  // Logical Cube Mapping & Verification (Phase 3 & PLL solver mapping)
  // ==========================================================================

  // Returns physical sticker color at exact coordinates in space pointing in a world direction
  _getStickerColorAt(x, y, z, worldDir) {
    // Find cubie in active grid list matching current coords
    const cubie = this.cubiesList.find(c => 
      c.userData.currentCoords.x === x && 
      c.userData.currentCoords.y === y && 
      c.userData.currentCoords.z === z
    );
    if (!cubie) return null;

    // Search children stickers
    for (const child of cubie.children) {
      if (child.userData && child.userData.localNormal) {
        // Transform local sticker normal to current World normal
        const wNorm = child.userData.localNormal.clone().applyQuaternion(cubie.quaternion).normalize();
        
        // If pointing in the target direction (dot product ~ 1.0)
        if (wNorm.dot(worldDir) > 0.8) {
          return child.userData.initialColor; // returns 'U', 'D', 'F', etc.
        }
      }
    }
    return null;
  }

  // Analyzes the current WebGL scene and returns the standardized 54 facelet string
  getFaceletString() {
    // Dynamically identify color identity of the centers of the 6 faces to support custom camera space
    const U_ref = this._getStickerColorAt(0, 1, 0, new THREE.Vector3(0, 1, 0)) || 'U';
    const D_ref = this._getStickerColorAt(0, -1, 0, new THREE.Vector3(0, -1, 0)) || 'D';
    const F_ref = this._getStickerColorAt(0, 0, 1, new THREE.Vector3(0, 0, 1)) || 'F';
    const B_ref = this._getStickerColorAt(0, 0, -1, new THREE.Vector3(0, 0, -1)) || 'B';
    const L_ref = this._getStickerColorAt(-1, 0, 0, new THREE.Vector3(-1, 0, 0)) || 'L';
    const R_ref = this._getStickerColorAt(1, 0, 0, new THREE.Vector3(1, 0, 0)) || 'R';

    // Map the resolved characters to WCA standardized keys
    const colorCharToWcaKey = (c) => {
      if (c === U_ref) return 'U';
      if (c === D_ref) return 'D';
      if (c === F_ref) return 'F';
      if (c === B_ref) return 'B';
      if (c === L_ref) return 'L';
      if (c === R_ref) return 'R';
      return c;
    };

    // Full 54 Index Mapping Grid
    const mapping = [
      // U Face (0..8) - worldDir = (0, 1, 0)
      { x: -1, y: 1, z: -1, dir: new THREE.Vector3(0, 1, 0) },
      { x: 0, y: 1, z: -1, dir: new THREE.Vector3(0, 1, 0) },
      { x: 1, y: 1, z: -1, dir: new THREE.Vector3(0, 1, 0) },
      { x: -1, y: 1, z: 0, dir: new THREE.Vector3(0, 1, 0) },
      { x: 0, y: 1, z: 0, dir: new THREE.Vector3(0, 1, 0) },
      { x: 1, y: 1, z: 0, dir: new THREE.Vector3(0, 1, 0) },
      { x: -1, y: 1, z: 1, dir: new THREE.Vector3(0, 1, 0) },
      { x: 0, y: 1, z: 1, dir: new THREE.Vector3(0, 1, 0) },
      { x: 1, y: 1, z: 1, dir: new THREE.Vector3(0, 1, 0) },

      // R Face (9..17) - worldDir = (1, 0, 0)
      { x: 1, y: 1, z: 1, dir: new THREE.Vector3(1, 0, 0) },
      { x: 1, y: 1, z: 0, dir: new THREE.Vector3(1, 0, 0) },
      { x: 1, y: 1, z: -1, dir: new THREE.Vector3(1, 0, 0) },
      { x: 1, y: 0, z: 1, dir: new THREE.Vector3(1, 0, 0) },
      { x: 1, y: 0, z: 0, dir: new THREE.Vector3(1, 0, 0) },
      { x: 1, y: 0, z: -1, dir: new THREE.Vector3(1, 0, 0) },
      { x: 1, y: -1, z: 1, dir: new THREE.Vector3(1, 0, 0) },
      { x: 1, y: -1, z: 0, dir: new THREE.Vector3(1, 0, 0) },
      { x: 1, y: -1, z: -1, dir: new THREE.Vector3(1, 0, 0) },

      // F Face (18..26) - worldDir = (0, 0, 1)
      { x: -1, y: 1, z: 1, dir: new THREE.Vector3(0, 0, 1) },
      { x: 0, y: 1, z: 1, dir: new THREE.Vector3(0, 0, 1) },
      { x: 1, y: 1, z: 1, dir: new THREE.Vector3(0, 0, 1) },
      { x: -1, y: 0, z: 1, dir: new THREE.Vector3(0, 0, 1) },
      { x: 0, y: 0, z: 1, dir: new THREE.Vector3(0, 0, 1) },
      { x: 1, y: 0, z: 1, dir: new THREE.Vector3(0, 0, 1) },
      { x: -1, y: -1, z: 1, dir: new THREE.Vector3(0, 0, 1) },
      { x: 0, y: -1, z: 1, dir: new THREE.Vector3(0, 0, 1) },
      { x: 1, y: -1, z: 1, dir: new THREE.Vector3(0, 0, 1) },

      // D Face (27..35) - worldDir = (0, -1, 0)
      { x: -1, y: -1, z: 1, dir: new THREE.Vector3(0, -1, 0) },
      { x: 0, y: -1, z: 1, dir: new THREE.Vector3(0, -1, 0) },
      { x: 1, y: -1, z: 1, dir: new THREE.Vector3(0, -1, 0) },
      { x: -1, y: -1, z: 0, dir: new THREE.Vector3(0, -1, 0) },
      { x: 0, y: -1, z: 0, dir: new THREE.Vector3(0, -1, 0) },
      { x: 1, y: -1, z: 0, dir: new THREE.Vector3(0, -1, 0) },
      { x: -1, y: -1, z: -1, dir: new THREE.Vector3(0, -1, 0) },
      { x: 0, y: -1, z: -1, dir: new THREE.Vector3(0, -1, 0) },
      { x: 1, y: -1, z: -1, dir: new THREE.Vector3(0, -1, 0) },

      // L Face (36..44) - worldDir = (-1, 0, 0)
      { x: -1, y: 1, z: -1, dir: new THREE.Vector3(-1, 0, 0) },
      { x: -1, y: 1, z: 0, dir: new THREE.Vector3(-1, 0, 0) },
      { x: -1, y: 1, z: 1, dir: new THREE.Vector3(-1, 0, 0) },
      { x: -1, y: 0, z: -1, dir: new THREE.Vector3(-1, 0, 0) },
      { x: -1, y: 0, z: 0, dir: new THREE.Vector3(-1, 0, 0) },
      { x: -1, y: 0, z: 1, dir: new THREE.Vector3(-1, 0, 0) },
      { x: -1, y: -1, z: -1, dir: new THREE.Vector3(-1, 0, 0) },
      { x: -1, y: -1, z: 0, dir: new THREE.Vector3(-1, 0, 0) },
      { x: -1, y: -1, z: 1, dir: new THREE.Vector3(-1, 0, 0) },

      // B Face (45..53) - worldDir = (0, 0, -1)
      { x: 1, y: 1, z: -1, dir: new THREE.Vector3(0, 0, -1) },
      { x: 0, y: 1, z: -1, dir: new THREE.Vector3(0, 0, -1) },
      { x: -1, y: 1, z: -1, dir: new THREE.Vector3(0, 0, -1) },
      { x: 1, y: 0, z: -1, dir: new THREE.Vector3(0, 0, -1) },
      { x: 0, y: 0, z: -1, dir: new THREE.Vector3(0, 0, -1) },
      { x: -1, y: 0, z: -1, dir: new THREE.Vector3(0, 0, -1) },
      { x: 1, y: -1, z: -1, dir: new THREE.Vector3(0, 0, -1) },
      { x: 0, y: -1, z: -1, dir: new THREE.Vector3(0, 0, -1) },
      { x: -1, y: -1, z: -1, dir: new THREE.Vector3(0, 0, -1) }
    ];

    let stateStr = '';
    for (const m of mapping) {
      const col = this._getStickerColorAt(m.x, m.y, m.z, m.dir);
      stateStr += colorCharToWcaKey(col || ' ');
    }
    return stateStr;
  }

  _checkSolveState() {
    const faceletStr = this.getFaceletString();
    if (CubeSolver.isSolved(faceletStr)) {
      this._dispatch('solved');
    }
  }

  // ==========================================================================
  // Public ES Module APIs (Section 4.2)
  // ==========================================================================

  // Automatically scrambles the cube using WCA moves
  scramble(steps = 20, callback = null) {
    if (this.isAnimating) return;
    this.isAnimating = true;

    const rawMoves = ['U', 'D', 'F', 'B', 'L', 'R'];
    const modifiers = ['', "'", '2'];
    const generated = [];
    let lastFace = '';

    for (let i = 0; i < steps; i++) {
      let face = '';
      do {
        face = rawMoves[Math.floor(Math.random() * rawMoves.length)];
      } while (face === lastFace); // Prevent back-to-back same face turns
      
      const mod = modifiers[Math.floor(Math.random() * modifiers.length)];
      generated.push(face + mod);
      lastFace = face;
    }

    const scrambleFormula = generated.join(' ');
    this.scrambleHistory = [...generated]; // Save for Rewind Solve
    
    // Animate scramble formula rapidly
    this.applyMoves(scrambleFormula, () => {
      this.movesCount = 0; // Clear counters for game play
      this._dispatch('stateChange');
      this.isAnimating = false;
      if (callback) callback(scrambleFormula);
    }, 110); // Rapid animation speed (110ms per turn)
  }

  // Instantly resets to solved state
  reset() {
    this.animationQueue = [];
    this.isAnimating = false;
    this.scrambleHistory = [];
    this.movesCount = 0;

    // Reset position and rotations of each cubie back to coordinate grid default
    for (const c of this.cubiesList) {
      c.position.set(
        c.userData.initialCoords.x * this.spacing,
        c.userData.initialCoords.y * this.spacing,
        c.userData.initialCoords.z * this.spacing
      );
      c.quaternion.set(0, 0, 0, 1);
      c.userData.currentCoords.x = c.userData.initialCoords.x;
      c.userData.currentCoords.y = c.userData.initialCoords.y;
      c.userData.currentCoords.z = c.userData.initialCoords.z;
    }

    this._dispatch('stateChange');
  }

  // Option A: Rewind Solve
  solveRewind(callback = null) {
    if (this.isAnimating || this.scrambleHistory.length === 0) return;
    this.isAnimating = true;

    // Generate reverse movements of scramble history
    const reverseMoves = this.scrambleHistory.slice().reverse().map(m => {
      if (m.endsWith("'")) return m[0]; // R' -> R
      if (m.endsWith('2')) return m;    // R2 -> R2
      return m + "'";                   // R  -> R'
    });

    this.applyMoves(reverseMoves.join(' '), () => {
      this.scrambleHistory = [];
      this.isAnimating = false;
      this._dispatch('solved');
      if (callback) callback();
    }, 120); // Fast rewind solve speed
  }

  // Option B: Algorithmic Solver (LBL)
  solveAlgorithmic(callback = null) {
    if (this.isAnimating) return;

    const faceletStr = this.getFaceletString();
    
    // Check if already solved
    if (CubeSolver.isSolved(faceletStr)) {
      this._dispatch('solved');
      return;
    }

    // Call lightweight LBL Solver Engine
    const solutionStr = CubeSolver.solve(faceletStr);
    
    if (!solutionStr) {
      alert("方塊目前狀態不正確或無法求解，請點選 RESET_STATE 重設。");
      return;
    }

    this.isAnimating = true;

    // Run solve sequence with animations
    this.applyMoves(solutionStr, () => {
      this.isAnimating = false;
      this._dispatch('solved');
      if (callback) callback(solutionStr);
    }, 350); // Standard readable animation speed
  }

  // Animate a series of WCA moves sequentially
  applyMoves(movesString, callback = null, duration = 300) {
    const moves = movesString.trim().split(/\s+/).filter(m => m !== '');
    if (moves.length === 0) {
      if (callback) callback();
      return;
    }

    let moveIndex = 0;

    const nextMove = () => {
      if (moveIndex >= moves.length) {
        if (callback) callback();
        return;
      }

      const move = moves[moveIndex++];
      this._animateSingleMove(move, duration, () => {
        nextMove();
      });
    };

    nextMove();
  }

  _animateSingleMove(move, duration, callback) {
    const face = move[0];
    const modifier = move.substring(1);
    
    let layer = 0;
    let axisName = 'y';
    let axisVec = new THREE.Vector3(0, 1, 0);

    // Map face name to coordinates layer
    if (face === 'U') { layer = 1; axisName = 'y'; axisVec = new THREE.Vector3(0, 1, 0); }
    else if (face === 'D') { layer = -1; axisName = 'y'; axisVec = new THREE.Vector3(0, 1, 0); }
    else if (face === 'R') { layer = 1; axisName = 'x'; axisVec = new THREE.Vector3(1, 0, 0); }
    else if (face === 'L') { layer = -1; axisName = 'x'; axisVec = new THREE.Vector3(1, 0, 0); }
    else if (face === 'F') { layer = 1; axisName = 'z'; axisVec = new THREE.Vector3(0, 0, 1); }
    else if (face === 'B') { layer = -1; axisName = 'z'; axisVec = new THREE.Vector3(0, 0, 1); }
    else {
      // Middle or other unsupported moves: bypass animation quickly
      if (callback) callback();
      return;
    }

    // Determine target rotation angle in radians
    const count = modifier === '2' ? 2 : (modifier === "'" ? -1 : 1);
    
    // CW / CCW directions matching 3D coordinate space pivots
    let baseAngle = -Math.PI / 2;
    if (face === 'U' || face === 'R' || face === 'F') {
      baseAngle = -Math.PI / 2;
    } else {
      baseAngle = Math.PI / 2;
    }
    const targetAngle = baseAngle * count;

    // Filter cubies
    const list = this.cubiesList.filter(c => {
      const p = c.position.dot(axisVec) / this.spacing;
      return Math.round(p) === layer;
    });

    // Create pivot
    const pivot = new THREE.Group();
    this.cubeGroup.add(pivot);
    for (const c of list) {
      pivot.attach(c);
    }

    this._dispatch('moveStart', { notation: move });

    const startTime = performance.now();
    const animate = (now) => {
      const elapsed = now - startTime;
      const t = Math.min(elapsed / duration, 1.0);
      
      // Smooth cubic ease out
      const easeVal = 1 - Math.pow(1 - t, 3);
      pivot.rotation[axisName] = targetAngle * easeVal;

      if (t < 1.0) {
        requestAnimationFrame(animate);
      } else {
        pivot.rotation[axisName] = targetAngle;
        
        // Return cubies and delete pivot
        for (const c of list) {
          c.updateMatrixWorld();
          this.cubeGroup.attach(c);
        }
        this.cubeGroup.remove(pivot);

        // Update logical coords
        for (const c of list) {
          c.userData.currentCoords.x = Math.round(c.position.x / this.spacing);
          c.userData.currentCoords.y = Math.round(c.position.y / this.spacing);
          c.userData.currentCoords.z = Math.round(c.position.z / this.spacing);
        }

        this.movesCount++;
        this._dispatch('moveComplete', { notation: move, totalMoves: this.movesCount });

        if (callback) callback();
      }
    };
    requestAnimationFrame(animate);
  }

  // Smoothly resets camera angle to initial isometric pitch/yaw
  resetView() {
    const duration = 500;
    const startYaw = this.currentYaw;
    const startPitch = this.currentPitch;
    const startZoom = this.zoomCurrent;

    const targetYaw = Math.PI / 4;
    const targetPitch = 0.61547;
    const targetZoom = 1.0;

    const startTime = performance.now();

    const anim = (now) => {
      const elapsed = now - startTime;
      const t = Math.min(elapsed / duration, 1.0);
      const ease = 1 - Math.pow(1 - t, 3); // ease-out cubic

      this.currentYaw = startYaw + (targetYaw - startYaw) * ease;
      this.currentPitch = startPitch + (targetPitch - startPitch) * ease;
      this.zoomCurrent = startZoom + (targetZoom - startZoom) * ease;
      
      this.targetYaw = this.currentYaw;
      this.targetPitch = this.currentPitch;
      this.zoomTarget = this.zoomCurrent;

      this.cubeGroup.rotation.y = this.currentYaw;
      this.cubeGroup.rotation.x = this.currentPitch;
      
      this.camera.zoom = this.zoomCurrent;
      this.camera.updateProjectionMatrix();

      if (t < 1.0) {
        requestAnimationFrame(anim);
      }
    };
    requestAnimationFrame(anim);
  }

  destroy() {
    this.renderer.dispose();
    this.container.innerHTML = '';
    this.cubiesList = [];
    this.stickersList = [];
    this.events = {};
  }

  // ==========================================================================
  // Private Event Dispatcher & Loop
  // ==========================================================================

  on(eventName, fn) {
    if (!this.events[eventName]) this.events[eventName] = [];
    this.events[eventName].push(fn);
  }

  _dispatch(eventName, data) {
    if (this.events[eventName]) {
      for (const fn of this.events[eventName]) {
        fn(data);
      }
    }
  }

  _animate() {
    requestAnimationFrame(() => this._animate());

    // Damp camera rotations (lerp interpolation for extreme fluid physics feel)
    this.currentYaw += (this.targetYaw - this.currentYaw) * 0.08;
    this.currentPitch += (this.targetPitch - this.currentPitch) * 0.08;
    this.zoomCurrent += (this.zoomTarget - this.zoomCurrent) * 0.08;

    this.cubeGroup.rotation.y = this.currentYaw;
    this.cubeGroup.rotation.x = this.currentPitch;

    this.camera.zoom = this.zoomCurrent;
    this.camera.updateProjectionMatrix();

    // Render WebGL frame
    this.renderer.render(this.scene, this.camera);
  }
}
