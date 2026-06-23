/**
 * Entry point — wires up input events and UI buttons.
 */
(function () {
  'use strict';

  const canvas = document.getElementById('game-canvas');
  const wrapper = document.getElementById('game-wrapper');

  // Active pointer tracking
  let activePointerId = null;

  /** Convert client coords to canvas coords */
  function getCanvasPos(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left) * (Renderer.width / rect.width),
      y: (clientY - rect.top) * (Renderer.height / rect.height)
    };
  }

  /** Pointer down — start aim */
  function handlePointerDown(e) {
    if (Game.state === Game.STATE.WIN || Game.state === Game.STATE.LOSE) return;

    e.preventDefault();
    const pos = getCanvasPos(e.clientX, e.clientY);
    if (Game.onPointerDown(pos.x, pos.y)) {
      activePointerId = e.pointerId;
      canvas.setPointerCapture(e.pointerId);
    }
  }

  /** Pointer move — update aim */
  function handlePointerMove(e) {
    if (e.pointerId !== activePointerId) return;
    const pos = getCanvasPos(e.clientX, e.clientY);
    Game.onPointerMove(pos.x, pos.y);
  }

  /** Pointer up — fire shot */
  function handlePointerUp(e) {
    if (e.pointerId !== activePointerId) return;
    activePointerId = null;
    try {
      canvas.releasePointerCapture(e.pointerId);
    } catch (_) { /* pointer may already be released */ }
    Game.onPointerUp();
  }

  // Register pointer events (works for mouse + touch)
  canvas.addEventListener('pointerdown', handlePointerDown);
  canvas.addEventListener('pointermove', handlePointerMove);
  canvas.addEventListener('pointerup', handlePointerUp);
  canvas.addEventListener('pointercancel', handlePointerUp);

  // Prevent page scroll during gameplay, but allow scroll in product picker / forms
  wrapper.addEventListener('touchmove', (e) => {
    if (e.target.closest('.product-grid, .overlay-scroll')) return;
    e.preventDefault();
  }, { passive: false });

  // UI buttons
  document.getElementById('start-btn').addEventListener('click', () => Game.start());
  document.getElementById('replay-win-btn').addEventListener('click', () => {
    UI.goToProductSelect();
  });
  document.getElementById('replay-lose-btn').addEventListener('click', () => {
    UI.goToProductSelect();
  });

  // Boot game
  Game.setup(canvas);
  UI.init();
})();
