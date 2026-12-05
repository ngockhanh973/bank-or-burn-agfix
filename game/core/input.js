// BANK OR BURN — keyboard and mouse state.
// Keys (from the design): W thrust, A/D turn, S brake, Space scan, F dock,
// M map, 1-3 buy refit, P pause, R new run, Esc close/pause, T time-skip
// while docked. Mouse: click plots a course, hover drives tooltips.
(function () {
  'use strict';

  var keys = {};
  var pressed = {};
  var mouse = { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0, down: false };
  // Per-frame snapshot (see beginFrame): one keypress must act exactly
  // once per animation frame even when the loop runs several fixed
  // 1/60s steps per frame.
  var framePressed = {};
  var frameClicked = false;
  var frameClickX = 0;
  var frameClickY = 0;

  function keyName(e) {
    var k = e.key || '';
    if (k === ' ') return 'SPACE';
    return k.toUpperCase();
  }

  function onKeyDown(e) {
    var k = keyName(e);
    if (!keys[k]) pressed[k] = true;
    keys[k] = true;
    // Keep the page from scrolling on game keys.
    if (k === 'SPACE' || k === 'ARROWUP' || k === 'ARROWDOWN') {
      if (e.preventDefault) e.preventDefault();
    }
  }

  function onKeyUp(e) {
    keys[e.key ? keyName(e) : ''] = false;
  }

  function onMouseMove(e) {
    var rect = BOB.canvas ? BOB.canvas.getBoundingClientRect() : { left: 0, top: 0, width: 1280, height: 720 };
    var sx = 1280 / (rect.width || 1280);
    var sy = 720 / (rect.height || 720);
    mouse.x = (e.clientX - rect.left) * sx;
    mouse.y = (e.clientY - rect.top) * sy;
  }

  function onMouseDown(e) {
    onMouseMove(e);
    mouse.down = true;
    mouse.clicked = true;
    mouse.clickX = mouse.x;
    mouse.clickY = mouse.y;
  }

  function onMouseUp() {
    mouse.down = false;
  }

  function init() {
    if (typeof window === 'undefined') return;
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    if (BOB.canvas) {
      BOB.canvas.addEventListener('mousemove', onMouseMove);
      BOB.canvas.addEventListener('mousedown', onMouseDown);
      window.addEventListener('mouseup', onMouseUp);
    }
  }

  function isDown(k) {
    return !!keys[k];
  }

  // Snapshot the presses that arrived since the last frame. The loop
  // runs several fixed 1/60s steps per frame; without the snapshot a
  // single keypress would be read once per step, so a toggle (M/P/Esc)
  // could fire an even number of times and cancel itself. endStep()
  // consumes the snapshot after each step, so step 1 acts on the press
  // and steps 2-5 see nothing. A press that lands on a 0-step frame is
  // NOT lost: endFrame() never clears the snapshot, so beginFrame()
  // carries it into the next frame.
  function beginFrame() {
    var k;
    for (k in pressed) framePressed[k] = true;
    pressed = {};
    if (mouse.clicked) {
      frameClicked = true;
      frameClickX = mouse.clickX;
      frameClickY = mouse.clickY;
      mouse.clicked = false;
    }
  }

  function endStep() {
    framePressed = {};
    frameClicked = false;
  }

  // True only on the frame the key went down (one step sees it).
  function wasPressed(k) {
    return !!framePressed[k];
  }

  // The click for this frame (canvas coords), or null. Consumed on read.
  function consumeClick() {
    if (!frameClicked) return null;
    frameClicked = false;
    return { x: frameClickX, y: frameClickY };
  }

  function endFrame() {
    pressed = {};
    mouse.clicked = false;
  }

  BOB.core.input = {
    init: init,
    isDown: isDown,
    wasPressed: wasPressed,
    beginFrame: beginFrame,
    endStep: endStep,
    consumeClick: consumeClick,
    endFrame: endFrame,
    mouse: mouse,
    keys: keys
  };
})(typeof window !== 'undefined' ? window : globalThis);
