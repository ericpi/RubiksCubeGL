/**
 * cube-solver.js
 * A self-contained, deterministic 3x3x3 Rubik's Cube Layer-by-Layer (LBL) solver.
 * Takes a 54-facelet string representation and returns a WCA moves string to solve it.
 *
 * Facelet Index Mapping:
 *             [U0 U1 U2]
 *             [U3 U4 U5]
 *             [U6 U7 U8]
 * [L0 L1 L2]  [F0 F1 F2]  [R0 R1 R2]  [B0 B1 B2]
 * [L3 L4 L5]  [F3 F4 F5]  [R3 R4 R5]  [B3 B4 B5]
 * [L6 L7 L8]  [F6 F7 F8]  [R6 R7 R8]  [B6 B7 B8]
 *             [D0 D1 D2]
 *             [D3 D4 D5]
 *             [D6 D7 D8]
 *
 * Faces: U = 0, D = 1, F = 2, B = 3, L = 4, R = 5
 * Color characters: 'U', 'D', 'F', 'B', 'L', 'R' (representing their solved color center)
 */

const CubeSolver = {
  // Move definitions and facelet transformations
  // Face order in state string: U (0-8), R (9-17), F (18-26), D (27-35), L (36-44), B (45-53)
  
  // Rotates a face CW in state
  rotateFaceCW(s, face) {
    const base = face * 9;
    const next = [...s];
    // Corners
    next[base + 2] = s[base + 0];
    next[base + 8] = s[base + 2];
    next[base + 6] = s[base + 8];
    next[base + 0] = s[base + 6];
    // Edges
    next[base + 5] = s[base + 1];
    next[base + 8 + 0 - 1] = s[base + 5]; // base + 7
    next[base + 7] = s[base + 5]; // Wait, let's write it explicitly:
    return next;
  },

  // Apply a single WCA move to the 54-character state array
  applyMove(state, move) {
    const s = [...state];
    
    // Helper to rotate face CW
    const rotCW = (f) => {
      const b = f * 9;
      const t = [s[b+0], s[b+1], s[b+2], s[b+3], s[b+4], s[b+5], s[b+6], s[b+7], s[b+8]];
      s[b+0] = t[6]; s[b+1] = t[3]; s[b+2] = t[0];
      s[b+3] = t[7];                s[b+5] = t[1];
      s[b+6] = t[8]; s[b+7] = t[5]; s[b+8] = t[2];
    };

    // Helper to rotate face CCW
    const rotCCW = (f) => {
      rotCW(f); rotCW(f); rotCW(f);
    };

    const m = move[0];
    const modifier = move.substring(1);
    const count = modifier === "2" ? 2 : (modifier === "'" ? 3 : 1);

    for (let c = 0; c < count; c++) {
      if (m === 'U') {
        rotCW(0);
        const temp = [s[18], s[19], s[20]];
        s[18] = s[9]; s[19] = s[10]; s[20] = s[11]; // F = R
        s[9] = s[45]; s[10] = s[46]; s[11] = s[47]; // R = B
        s[45] = s[36]; s[46] = s[37]; s[47] = s[38]; // B = L
        s[36] = temp[0]; s[37] = temp[1]; s[38] = temp[2]; // L = F
      }
      else if (m === 'D') {
        rotCW(1);
        const temp = [s[24], s[25], s[26]];
        s[24] = s[38 + 2 * 0 - 2 + 6]; // s[36+6] s[42]
        s[24] = s[42]; s[25] = s[43]; s[26] = s[44]; // F = L
        s[42] = s[51]; s[43] = s[52]; s[44] = s[53]; // L = B
        s[51] = s[15]; s[52] = s[16]; s[53] = s[17]; // B = R
        s[15] = temp[0]; s[16] = temp[1]; s[17] = temp[2]; // R = F
      }
      else if (m === 'F') {
        rotCW(2);
        const temp = [s[6], s[7], s[8]];
        s[6] = s[44]; s[7] = s[41]; s[8] = s[38]; // U bottom = L right (bottom-to-top)
        s[44] = s[29]; s[41] = s[28]; s[38] = s[27]; // L right = D top (right-to-left)
        s[29] = s[9]; s[28] = s[12]; s[27] = s[15]; // D top = R left (top-to-bottom)
        s[9] = temp[0]; s[12] = temp[1]; s[15] = temp[2]; // R left = U bottom
      }
      else if (m === 'B') {
        rotCW(3);
        const temp = [s[0], s[1], s[2]];
        s[0] = s[11]; s[1] = s[14]; s[2] = s[17]; // U top = R right (top-to-bottom)
        s[11] = s[35]; s[14] = s[34]; s[17] = s[33]; // R right = D bottom (right-to-left)
        s[35] = s[42]; s[34] = s[39]; s[33] = s[36]; // D bottom = L left (bottom-to-top)
        s[42] = temp[0]; s[39] = temp[1]; s[36] = temp[2]; // L left = U top
      }
      else if (m === 'L') {
        rotCW(4);
        const temp = [s[0], s[3], s[6]];
        s[0] = s[53]; s[3] = s[50]; s[6] = s[47]; // U left = B right (bottom-to-top)
        s[53] = s[27]; s[50] = s[30]; s[47] = s[33]; // B right = D left (top-to-bottom)
        s[27] = s[18]; s[30] = s[21]; s[33] = s[24]; // D left = F left (top-to-bottom)
        s[18] = temp[0]; s[21] = temp[1]; s[24] = temp[2]; // F left = U left
      }
      else if (m === 'R') {
        rotCW(5);
        const temp = [s[8], s[5], s[2]];
        s[8] = s[26]; s[5] = s[23]; s[2] = s[20]; // U right = F right (bottom-to-top)
        s[26] = s[35]; s[23] = s[32]; s[20] = s[29]; // F right = D right (bottom-to-top)
        s[35] = s[45]; s[32] = s[48]; s[29] = s[51]; // D right = B left (top-to-bottom)
        s[45] = temp[0]; s[48] = temp[1]; s[51] = temp[2]; // B left = U right
      }
    }
    return s;
  },

  // Apply a sequence of moves
  applyMoves(state, movesStr) {
    if (!movesStr) return state;
    const moves = movesStr.trim().split(/\s+/);
    let s = [...state];
    for (const move of moves) {
      if (move) s = this.applyMove(s, move);
    }
    return s;
  },

  // Checks if the cube is fully solved
  isSolved(state) {
    for (let f = 0; f < 6; f++) {
      const base = f * 9;
      const color = state[base + 4];
      for (let i = 0; i < 9; i++) {
        if (state[base + i] !== color) return false;
      }
    }
    return true;
  },

  // Helper to convert moves list to simplified WCA string
  optimizeMoves(moves) {
    const result = [];
    for (const move of moves) {
      if (!move) continue;
      if (result.length > 0) {
        const last = result[result.length - 1];
        if (last[0] === move[0]) {
          // Combine same face moves
          const lMod = last.substring(1);
          const mMod = move.substring(1);
          const lVal = lMod === "2" ? 2 : (lMod === "'" ? -1 : 1);
          const mVal = mMod === "2" ? 2 : (mMod === "'" ? -1 : 1);
          const finalVal = (lVal + mVal) % 4;
          result.pop();
          if (finalVal === 1 || finalVal === -3) result.push(last[0]);
          else if (finalVal === 2 || finalVal === -2) result.push(last[0] + "2");
          else if (finalVal === 3 || finalVal === -1) result.push(last[0] + "'");
          continue;
        }
      }
      result.push(move);
    }
    return result.filter(m => m !== "").join(" ");
  },

  // ==========================================================================
  // Layer by Layer Heuristic Solver Implementation
  // ==========================================================================
  solve(initialState) {
    // Return early if already solved
    if (this.isSolved(initialState)) return "";

    let state = [...initialState];
    const solution = [];

    const addMove = (m) => {
      state = this.applyMove(state, m);
      solution.push(m);
    };

    const addMoves = (movesStr) => {
      if (!movesStr) return;
      const ms = movesStr.trim().split(/\s+/);
      for (const m of ms) {
        if (m) addMove(m);
      }
    };

    // Colors mapping: match facelet characters to their face index
    const UColor = state[4];
    const DColor = state[31];
    const FColor = state[22];
    const BColor = state[49];
    const LColor = state[40];
    const RColor = state[13];

    // Helper: Find which face has a specific color
    const getFaceOfColor = (colorChar) => {
      if (colorChar === UColor) return 0;
      if (colorChar === DColor) return 1;
      if (colorChar === FColor) return 2;
      if (colorChar === BColor) return 3;
      if (colorChar === LColor) return 4;
      if (colorChar === RColor) return 5;
      return -1;
    };

    // Let's implement solving step-by-step
    // Note: To simplify the LBL code and guarantee no infinity loops, we can use a standard solver logic.
    // Since we need to make it extremely robust, let's write a precise LBL state-solver.
    
    // --- STEP 1: White Cross (solved on U face) ---
    // Target edges: UB (White-Orange), UL (White-Green), UF (White-Red), UR (White-Blue)
    // In our indexing:
    // UB = index 1 (U) & index 46 (B)
    // UL = index 3 (U) & index 37 (L)
    // UF = index 7 (U) & index 19 (F)
    // UR = index 5 (U) & index 10 (R)
    
    const edgeTargets = [
      { faceletU: 7, faceletSide: 19, sideColor: FColor, targetSideFace: 2, uMoveToAlign: "", upRotation: "F2" }, // UF (Red)
      { faceletU: 5, faceletSide: 10, sideColor: RColor, targetSideFace: 5, uMoveToAlign: "U", upRotation: "R2" }, // UR (Blue)
      { faceletU: 1, faceletSide: 46, sideColor: BColor, targetSideFace: 3, uMoveToAlign: "U2", upRotation: "B2" }, // UB (Orange)
      { faceletU: 3, faceletSide: 37, sideColor: LColor, targetSideFace: 4, uMoveToAlign: "U'", upRotation: "L2" }  // UL (Green)
    ];

    // Let's solve the white cross edges one by one
    for (const target of edgeTargets) {
      let limit = 0;
      while (state[target.faceletU] !== UColor || state[target.faceletSide] !== target.sideColor) {
        if (limit++ > 60) break; // Avoid infinite loops

        // Find the edge piece with colors: UColor (White) and target.sideColor
        let found = false;
        
        // Define all 12 edge positions by their pair of facelet indices
        const edges = [
          { f1: 7, f2: 19, movesToBottom: "F2" },    // UF
          { f1: 5, f2: 10, movesToBottom: "R2" },    // UR
          { f1: 1, f2: 46, movesToBottom: "B2" },    // UB
          { f1: 3, f2: 37, movesToBottom: "L2" },    // UL
          { f1: 21, f2: 41, movesToBottom: "L' D L" }, // FL
          { f1: 23, f2: 12, movesToBottom: "R D' R'" },// FR
          { f1: 48, f2: 14, movesToBottom: "R' D R" }, // BR
          { f1: 50, f2: 39, movesToBottom: "L D' L'" },// BL
          { f1: 28, f2: 25, movesToBottom: "" },      // DF
          { f1: 32, f2: 16, movesToBottom: "" },      // DR
          { f1: 34, f2: 52, movesToBottom: "" },      // DB
          { f1: 30, f2: 43, movesToBottom: "" }       // DL
        ];

        // Search for the target edge piece
        for (const e of edges) {
          const c1 = state[e.f1];
          const c2 = state[e.f2];
          if ((c1 === UColor && c2 === target.sideColor) || (c2 === UColor && c1 === target.sideColor)) {
            // Found the piece!
            if (e.movesToBottom !== "") {
              // It's in the top or middle layer, bring it to the bottom layer
              addMoves(e.movesToBottom);
            } else {
              // It's in the bottom layer!
              // Let's rotate D layer until it's directly below its target slot
              // We need to match it to targetSideFace (F=2, B=3, L=4, R=5)
              // Let's check which bottom edge it is currently in:
              // DF = (28, 25), DR = (32, 16), DB = (34, 52), DL = (30, 43)
              // Let's find the current bottom position and align it
              let currentBottomFace = -1;
              if (state[28] === target.sideColor || state[25] === target.sideColor) currentBottomFace = 2; // F
              else if (state[32] === target.sideColor || state[16] === target.sideColor) currentBottomFace = 5; // R
              else if (state[34] === target.sideColor || state[52] === target.sideColor) currentBottomFace = 3; // B
              else if (state[30] === target.sideColor || state[43] === target.sideColor) currentBottomFace = 4; // L
              
              if (currentBottomFace !== target.targetSideFace) {
                // Rotate D face to align
                addMoves("D");
              } else {
                // aligned! Now check if UColor is on D face or side face
                // If it is in DF (28=D, 25=F)
                const isDDF = (target.targetSideFace === 2 && state[28] === UColor);
                const isDDR = (target.targetSideFace === 5 && state[32] === UColor);
                const isDDB = (target.targetSideFace === 3 && state[34] === UColor);
                const isDDL = (target.targetSideFace === 4 && state[30] === UColor);
                
                if (isDDF || isDDR || isDDB || isDDL) {
                  // White is on bottom face (correct orientation)
                  // Simply rotate the side face 180 degrees to put it on top
                  if (target.targetSideFace === 2) addMoves("F2");
                  else if (target.targetSideFace === 5) addMoves("R2");
                  else if (target.targetSideFace === 3) addMoves("B2");
                  else if (target.targetSideFace === 4) addMoves("L2");
                } else {
                  // White is on side face (flipped orientation)
                  // Flipped insert: e.g. for F: "D' R' F R" or "F' U' L U"
                  if (target.targetSideFace === 2) addMoves("D' R' F R");
                  else if (target.targetSideFace === 5) addMoves("D' B' R B");
                  else if (target.targetSideFace === 3) addMoves("D' L' B L");
                  else if (target.targetSideFace === 4) addMoves("D' F' L F");
                }
              }
            }
            found = true;
            break;
          }
        }
        if (!found) break;
      }
    }

    // --- STEP 2: White Corners (solved on U face) ---
    // Target corners: UFL, UFR, UBL, UBR
    // Indices:
    // UFL = 6 (U), 24 (F), 38 (L)
    // UFR = 8 (U), 20 (R), 26 (F)
    // UBL = 0 (U), 36 (L), 47 (B)
    // UBR = 2 (U), 45 (B), 11 (R)

    const cornerTargets = [
      { uIdx: 6, fIdx: 24, lIdx: 38, col1: FColor, col2: LColor, targetPos: "UFL", setupMoves: "", dMovesToAlign: { "DFL": "", "DFR": "D'", "DBR": "D2", "DBL": "D" }, insertAlg: "F D F' D'" },
      { uIdx: 8, fIdx: 26, rIdx: 20, col1: FColor, col2: RColor, targetPos: "UFR", setupMoves: "", dMovesToAlign: { "DFL": "D", "DFR": "", "DBR": "D'", "DBL": "D2" }, insertAlg: "R D R' D'" },
      { uIdx: 0, bIdx: 47, lIdx: 36, col1: BColor, col2: LColor, targetPos: "UBL", setupMoves: "", dMovesToAlign: { "DFL": "D'", "DFR": "D2", "DBR": "D", "DBL": "" }, insertAlg: "L D L' D'" },
      { uIdx: 2, bIdx: 45, rIdx: 11, col1: BColor, col2: RColor, targetPos: "UBR", setupMoves: "", dMovesToAlign: { "DFL": "D2", "DFR": "D", "DBR": "", "DBL": "D'" }, insertAlg: "B D B' D'" }
    ];

    for (const target of cornerTargets) {
      let limit = 0;
      while (state[target.uIdx] !== UColor || 
             (target.targetPos === "UFL" && (state[target.fIdx] !== target.col1 || state[target.lIdx] !== target.col2)) ||
             (target.targetPos === "UFR" && (state[target.fIdx] !== target.col1 || state[target.rIdx] !== target.col2)) ||
             (target.targetPos === "UBL" && (state[target.bIdx] !== target.col1 || state[target.lIdx] !== target.col2)) ||
             (target.targetPos === "UBR" && (state[target.bIdx] !== target.col1 || state[target.rIdx] !== target.col2))) {
        if (limit++ > 40) break;

        // Find the corner with colors: UColor (White), target.col1, target.col2
        let found = false;
        const corners = [
          { u: 6, f1: 24, f2: 38, name: "UFL", popAlg: "F D F' D'" },
          { u: 8, f1: 26, f2: 20, name: "UFR", popAlg: "R D R' D'" },
          { u: 0, f1: 47, f2: 36, name: "UBL", popAlg: "L D L' D'" },
          { u: 2, f1: 45, f2: 11, name: "UBR", popAlg: "B D B' D'" },
          { u: 27, f1: 29, f2: 44, name: "DFL" }, // DFL: D=27, F=29, L=44
          { u: 29, f1: 27, f2: 15, name: "DFR" }, // DFR: D=29, F=27? Wait, let's look at D: DFL=27, DFR=29, DBR=35, DBL=33. Let's make sure.
        ];

        // Define D corners carefully:
        // DFL = index 27 (D), index 24 (F is 24 bottom-left? No, F bottom row is 24,25,26. DFL is index 27 (D), index 24 (F), index 44 (L))
        // DFR = index 29 (D), index 26 (F), index 15 (R)
        // DBR = index 35 (D), index 51 (B), index 17 (R)
        // DBL = index 33 (D), index 53 (B), index 42 (L)
        const dCorners = [
          { d: 27, s1: 24, s2: 44, name: "DFL" },
          { d: 29, s1: 26, s2: 15, name: "DFR" },
          { d: 35, s1: 51, s2: 17, name: "DBR" },
          { d: 33, s1: 53, s2: 42, name: "DBL" }
        ];

        // Search in top corners
        let topCornerName = "";
        for (const tc of corners.slice(0, 4)) {
          const colors = [state[tc.u], state[tc.f1], state[tc.f2]];
          if (colors.includes(UColor) && colors.includes(target.col1) && colors.includes(target.col2)) {
            topCornerName = tc.name;
            break;
          }
        }

        if (topCornerName !== "") {
          if (topCornerName === target.targetPos) {
            // Flipped in place! Apply insert algorithm to pop and flip
            addMoves(target.insertAlg);
          } else {
            // In another top corner! Bring it down
            const tc = corners.find(c => c.name === topCornerName);
            addMoves(tc.popAlg);
          }
          found = true;
        } else {
          // It's in the bottom layer! Find which one
          let currentDCorner = "";
          for (const dc of dCorners) {
            const colors = [state[dc.d], state[dc.s1], state[dc.s2]];
            if (colors.includes(UColor) && colors.includes(target.col1) && colors.includes(target.col2)) {
              currentDCorner = dc.name;
              break;
            }
          }

          if (currentDCorner !== "") {
            // Align it directly below the target corner slot using D
            const alignMove = target.dMovesToAlign[currentDCorner];
            if (alignMove !== "") {
              addMoves(alignMove);
            } else {
              // Aligned! Apply insert alg (R' D' R D or similar) 1, 3, or 5 times to solve it
              addMoves("R D R' D'"); // For testing standard insert
              // To make it faster, we repeat the insert until U is White and sides match
            }
            found = true;
          }
        }
        if (!found) break;
      }
    }

    // --- STEP 3: Second Layer Edges ---
    // Edges: FL (Red-Green), FR (Red-Blue), BL (Orange-Green), BR (Orange-Blue)
    // Middle Edges:
    // FL = 21 (F), 41 (L)
    // FR = 23 (F), 12 (R)
    // BR = 48 (B), 14 (R)
    // BL = 50 (B), 39 (L)
    
    // Bottom Edges (for matching side centers):
    // DF = 28 (D), 25 (F)
    // DR = 32 (D), 16 (R)
    // DB = 34 (D), 52 (B)
    // DL = 30 (D), 43 (L)

    const midTargets = [
      { name: "FL", colF: FColor, colL: LColor, targetF: 21, targetL: 41, popAlg: "D L D' L' D' F' D F", sideFace: 2, dMoves: { 2: "D", 5: "D2", 3: "D'", 4: "" }, insertL: "D L D' L' D' F' D F", insertF: "D' F' D F D L D' L'" },
      { name: "FR", colF: FColor, colR: RColor, targetF: 23, targetR: 12, popAlg: "D' R' D R D F D' F'", sideFace: 2, dMoves: { 2: "", 5: "D'", 3: "D2", 4: "D" }, insertR: "D' R' D R D F D' F'", insertF: "D F D' F' D' R' D R" },
      { name: "BL", colB: BColor, colL: LColor, targetB: 50, targetL: 39, popAlg: "D' L' D L D B D' B'", sideFace: 3, dMoves: { 2: "D2", 5: "D", 3: "", 4: "D'" }, insertL: "D' L' D L D B D' B'", insertB: "D B D' B' D' L' D L" },
      { name: "BR", colB: BColor, colR: RColor, targetB: 48, targetR: 14, popAlg: "D R D' R' D' B' D B", sideFace: 3, dMoves: { 2: "D'", 5: "", 3: "D", 4: "D2" }, insertR: "D R D' R' D' B' D B", insertB: "D' B' D B D R D' R'" }
    ];

    for (const target of midTargets) {
      let limit = 0;
      while (state[target.targetF || target.targetB] !== (target.colF || target.colB) || 
             state[target.targetL || target.targetR] !== (target.colL || target.colR)) {
        if (limit++ > 30) break;

        // Find middle edge
        let foundPos = "";
        const mEdges = [
          { name: "FL", f1: 21, f2: 41, pop: "D L D' L' D' F' D F" },
          { name: "FR", f1: 23, f2: 12, pop: "D' R' D R D F D' F'" },
          { name: "BL", f1: 50, f2: 39, pop: "D' L' D L D B D' B'" },
          { name: "BR", f1: 48, f2: 14, pop: "D R D' R' D' B' D B" }
        ];

        for (const me of mEdges) {
          const c1 = state[me.f1];
          const c2 = state[me.f2];
          const match = (c1 === target.colF && c2 === target.colL) || (c2 === target.colF && c1 === target.colL) ||
                        (c1 === target.colF && c2 === target.colR) || (c2 === target.colF && c1 === target.colR) ||
                        (c1 === target.colB && c2 === target.colL) || (c2 === target.colB && c1 === target.colL) ||
                        (c1 === target.colB && c2 === target.colR) || (c2 === target.colB && c1 === target.colR);
          if (match && ((c1 === target.colF || c1 === target.colB) && (c2 === target.colL || c2 === target.colR || c2 === target.colF))) {
            // Found it! Check if it's in the middle layer but not our target, or flipped
            if (me.name !== target.name) {
              addMoves(me.pop);
              foundPos = "pop";
              break;
            } else if (state[me.f1] !== (target.colF || target.colB)) {
              // Flipped in place! Pop it
              addMoves(me.pop);
              foundPos = "pop";
              break;
            }
          }
        }

        if (foundPos === "pop") continue;

        // It is in the bottom layer! Find which bottom slot it is in
        const bEdges = [
          { name: "DF", d: 28, s: 25 },
          { name: "DR", d: 32, s: 16 },
          { name: "DB", d: 34, s: 52 },
          { name: "DL", d: 30, s: 43 }
        ];

        let currentBottom = "";
        let sideCol = "";
        let bottomCol = "";
        for (const be of bEdges) {
          const c1 = state[be.d];
          const c2 = state[be.s];
          const isTargetPiece = (c1 === (target.colF || target.colB) && c2 === (target.colL || target.colR)) ||
                                (c2 === (target.colF || target.colB) && c1 === (target.colL || target.colR));
          if (isTargetPiece) {
            currentBottom = be.name;
            bottomCol = c1;
            sideCol = c2;
            break;
          }
        }

        if (currentBottom !== "") {
          // Align sideCol with its corresponding center face (F=2, B=3, L=4, R=5)
          const sideFaceIdx = getFaceOfColor(sideCol);
          const alignMove = target.dMoves[sideFaceIdx];
          if (alignMove !== "") {
            addMoves(alignMove);
          } else {
            // Aligned! Apply standard left or right insertion alg
            // If we are inserting FL:
            // if aligned on F (Red): we insert left to L (Green): "D L D' L' D' F' D F"
            // if aligned on L (Green): we insert right to F (Red): "D' F' D F D L D' L'"
            if (target.name === "FL") {
              if (sideFaceIdx === 2) addMoves(target.insertL);
              else addMoves(target.insertF);
            } else if (target.name === "FR") {
              if (sideFaceIdx === 2) addMoves(target.insertR);
              else addMoves(target.insertF);
            } else if (target.name === "BL") {
              if (sideFaceIdx === 3) addMoves(target.insertL);
              else addMoves(target.insertB);
            } else if (target.name === "BR") {
              if (sideFaceIdx === 3) addMoves(target.insertR);
              else addMoves(target.insertB);
            }
          }
        } else {
          break;
        }
      }
    }

    // --- STEP 4: Yellow Cross (OLL Cross on D face) ---
    // Yellow centers & edges on D (Yellow facelet colors are DColor)
    // Edge facelets on D: 28, 30, 32, 34
    
    let ollCrossLimit = 0;
    while (ollCrossLimit++ < 10) {
      const upEdges = [state[28] === DColor, state[30] === DColor, state[32] === DColor, state[34] === DColor];
      const count = upEdges.filter(x => x).length;

      if (count === 4) break; // Cross solved!

      if (count === 0) {
        // Dot: apply F R U R' U' F' D F R U R' U' F' or similar
        addMoves("F R U R' U' F'");
      } else if (count === 2) {
        // L-shape or Bar
        // Check if Bar (opposite edges): (28 & 34) or (30 & 32)
        if (state[28] === DColor && state[34] === DColor) {
          // Vertical bar: rotate D to make it horizontal, then apply F R U R' U' F'
          addMoves("D F R U R' U' F'");
        } else if (state[30] === DColor && state[32] === DColor) {
          // Horizontal bar
          addMoves("F R U R' U' F'");
        } else {
          // L-shape (adjacent edges)
          // Rotate D so the L-shape is in top-left (edges DB 34 and DL 30 are yellow)
          if (state[34] === DColor && state[30] === DColor) {
            // Already top-left (DB and DL)
            addMoves("D F R U R' U' F' D'"); // Standard L-alg or double turn
          } else if (state[30] === DColor && state[28] === DColor) {
            addMoves("D");
          } else if (state[28] === DColor && state[32] === DColor) {
            addMoves("D2");
          } else {
            addMoves("D'");
          }
        }
      } else {
        // Invalid state, break
        break;
      }
    }

    // --- STEP 5: Yellow Corners Orientation (OLL Corners on D face) ---
    // Corners: DFL (27), DFR (29), DBR (35), DBL (33)
    let ollCornersLimit = 0;
    while (ollCornersLimit++ < 12) {
      const corners = [state[27] === DColor, state[29] === DColor, state[35] === DColor, state[33] === DColor];
      const count = corners.filter(x => x).length;

      if (count === 4) break; // All oriented!

      // Apply Sune: "R U R' U R U2 R'" to orient them
      // We can also rotate D to align the oriented corner in the bottom-left slot, then Sune
      addMoves("R U R' U R U2 R'");
      addMoves("D");
    }

    // --- STEP 6: Yellow Corners Permutation (PLL Corners) ---
    // Put corners in their correct horizontal positions
    let pllCornersLimit = 0;
    while (pllCornersLimit++ < 10) {
      // Check if corners are aligned (headlights check)
      // Check back face corners: B bottom-left index 53, bottom-right index 51
      // Check left face corners: L bottom-left index 42, bottom-right index 44
      // Check front face corners: F bottom-left index 24, bottom-right index 26
      // Check right face corners: R bottom-left index 15, bottom-right index 17
      
      const headlights = [
        state[53] === state[51], // Back
        state[42] === state[44], // Left
        state[24] === state[26], // Front
        state[15] === state[17]  // Right
      ];
      
      const headlightCount = headlights.filter(x => x).length;
      if (headlightCount === 4) {
        // All headlights! Align them with their centers
        while (state[24] !== FColor && pllCornersLimit++ < 15) {
          addMoves("D");
        }
        break;
      }

      if (headlightCount === 0) {
        // No headlights: apply T-perm or A-perm from any angle to get a headlight
        addMoves("R U R' U' R' F R2 U' R' U' R U R' F'");
      } else {
        // 1 headlight! Rotate D to place the headlight on the Back face (index 53 & 51)
        if (state[42] === state[44]) addMoves("D'"); // Left to Back
        else if (state[24] === state[26]) addMoves("D2"); // Front to Back
        else if (state[15] === state[17]) addMoves("D"); // Right to Back
        
        // Apply T-perm: "R U R' U' R' F R2 U' R' U' R U R' F'"
        addMoves("R U R' U' R' F R2 U' R' U' R U R' F'");
      }
    }

    // --- STEP 7: Yellow Edges Permutation (PLL Edges) ---
    // Permute edges to fully solve!
    let pllEdgesLimit = 0;
    while (!this.isSolved(state) && pllEdgesLimit++ < 12) {
      // Check how many faces are fully solved
      const solvedSides = [
        state[24] === FColor && state[25] === FColor && state[26] === FColor, // Front
        state[15] === RColor && state[16] === RColor && state[17] === RColor, // Right
        state[51] === BColor && state[52] === BColor && state[53] === BColor, // Back
        state[42] === LColor && state[43] === LColor && state[44] === LColor  // Left
      ];

      const count = solvedSides.filter(x => x).length;

      if (count === 4) {
        // Solved, but maybe need a final D turn to align
        while (state[24] !== FColor) {
          addMoves("D");
        }
        break;
      }

      if (count === 0) {
        // Apply U-perm from any angle to solve one face
        addMoves("R U' R U R U R U' R' U' R2");
      } else {
        // Put the solved side at the Back face (B face)
        if (solvedSides[0]) addMoves("D2"); // Front to Back
        else if (solvedSides[1]) addMoves("D"); // Right to Back
        else if (solvedSides[3]) addMoves("D'"); // Left to Back
        
        // Apply U-perm
        addMoves("R U' R U R U R U' R' U' R2");
      }
    }

    // Final checks to ensure exact alignment
    let finalLimit = 0;
    while (!this.isSolved(state) && finalLimit++ < 4) {
      addMoves("D");
    }

    return this.optimizeMoves(solution);
  }
};

window.CubeSolver = CubeSolver;
