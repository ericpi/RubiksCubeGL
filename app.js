/**
 * app.js
 * Glue code linking the 3D Rubik's Cube Visualizer with the glassmorphic HTML UI.
 * Manages game timers, move counters, WCA formula overlays, and solvers state feedback.
 */

import { RubiksCubeVisualizer } from './rubiks-cube-visualizer.js';

document.addEventListener('DOMContentLoaded', () => {
  const container = document.getElementById('cube-container');
  
  // UI Selectors
  const btnScramble = document.getElementById('btn-scramble');
  const btnSolveRewind = document.getElementById('btn-solve-rewind');
  const btnSolveAlgo = document.getElementById('btn-solve-algo');
  const btnReset = document.getElementById('btn-reset');
  const btnResetView = document.getElementById('btn-reset-view');
  
  const wcaText = document.getElementById('wca-text');
  const timerVal = document.getElementById('timer-val');
  const movesVal = document.getElementById('moves-val');
  const solverStatus = document.getElementById('solver-status');

  // Stats states
  let timerInterval = null;
  let startTime = null;
  let isTimerRunning = false;
  let hasInteracted = false;

  // Initialize the 3D Visualizer
  const cube = new RubiksCubeVisualizer(container, {
    theme: 'industrial-dark',
    interactive: true
  });

  // Expose instance to console for developer integration testing
  window.cube = cube;

  // ==========================================================================
  // Timer Management
  // ==========================================================================

  const startTimer = () => {
    if (isTimerRunning) return;
    isTimerRunning = true;
    startTime = performance.now();
    timerInterval = setInterval(() => {
      const elapsed = (performance.now() - startTime) / 1000;
      timerVal.innerHTML = `${elapsed.toFixed(2)}<span class="unit">s</span>`;
    }, 10); // 10ms high precision tick
  };

  const stopTimer = () => {
    if (!isTimerRunning) return;
    isTimerRunning = false;
    clearInterval(timerInterval);
  };

  const resetTimer = () => {
    stopTimer();
    timerVal.innerHTML = `00.00<span class="unit">s</span>`;
  };

  const resetStats = () => {
    resetTimer();
    movesVal.innerHTML = '000';
    hasInteracted = false;
    solverStatus.innerHTML = 'IDLE';
    solverStatus.style.color = '';
  };

  // ==========================================================================
  // Event Listeners from Visualizer Class (Section 4.3)
  // ==========================================================================

  // Triggers at the start of any move animation
  cube.on('moveStart', (e) => {
    // Start game timer on first user manual rotation
    if (!cube.isAnimating && !hasInteracted) {
      hasInteracted = true;
      startTimer();
      solverStatus.innerHTML = 'PLAYING';
      solverStatus.style.color = '#38bdf8'; // Glowing cyan
    }
  });

  // Triggers when a rotation snap finishes
  cube.on('moveComplete', (e) => {
    // Format moves count as 3-digit text (e.g. 003)
    const padded = String(e.totalMoves).padStart(3, '0');
    movesVal.innerHTML = padded;

    // Show dynamic move in WCA overlay panel if player is manually turning
    if (!cube.isAnimating) {
      wcaText.innerHTML = `PLAYER MOVE: ${e.notation}`;
    }
  });

  // Triggers when cube reaches solved state
  cube.on('solved', () => {
    stopTimer();
    solverStatus.innerHTML = 'SOLVED';
    solverStatus.style.color = '#00e676'; // Industrial green glow

    const finalTime = timerVal.innerText;
    const finalMoves = movesVal.innerText;
    wcaText.innerHTML = `SUCCESS! SOLVED IN ${finalTime} WITH ${finalMoves} MOVES.`;
  });

  // ==========================================================================
  // Control Panel Button Bindings
  // ==========================================================================

  // Scramble Button
  btnScramble.addEventListener('click', () => {
    if (cube.isAnimating) return;
    
    resetStats();
    solverStatus.innerHTML = 'SCRAMBLING...';
    solverStatus.style.color = '#ff9100'; // Warning orange
    wcaText.innerHTML = 'GENERATING SCRAMBLE...';

    cube.scramble(20, (scrambleFormula) => {
      solverStatus.innerHTML = 'SCRAMBLED';
      wcaText.innerHTML = scrambleFormula;
      
      // Update UI visual overlay to show completed formula
      btnSolveRewind.disabled = false;
      btnSolveAlgo.disabled = false;
    });
  });

  // Rewind Solve Button
  btnSolveRewind.addEventListener('click', () => {
    if (cube.isAnimating) return;
    if (cube.scrambleHistory.length === 0) {
      wcaText.innerHTML = 'NO SCRAMBLE HISTORY. PLEASE AUTO_SCRAMBLE FIRST.';
      return;
    }

    resetTimer();
    solverStatus.innerHTML = 'REWINDING...';
    solverStatus.style.color = '#ff9100';
    wcaText.innerHTML = 'REVERSING SCRAMBLE HISTORY...';

    cube.solveRewind(() => {
      // Completed callback handled by visualizer 'solved' event
    });
  });

  // Algorithmic Solve Button
  btnSolveAlgo.addEventListener('click', () => {
    if (cube.isAnimating) return;

    resetTimer();
    solverStatus.innerHTML = 'SOLVING...';
    solverStatus.style.color = '#ff9100';
    wcaText.innerHTML = 'COMPUTING LBL SOLUTION PATH...';

    // Solver logic is run inside visualizer
    setTimeout(() => {
      cube.solveAlgorithmic((solutionStr) => {
        if (solutionStr) {
          wcaText.innerHTML = `SOLUTION: ${solutionStr}`;
        }
      });
    }, 100); // Tiny pause to render "COMPUTING" text first
  });

  // Reset Button
  btnReset.addEventListener('click', () => {
    cube.reset();
    resetStats();
    wcaText.innerHTML = 'READY_STATE';
  });

  // Align View Button
  btnResetView.addEventListener('click', () => {
    cube.resetView();
  });
});
