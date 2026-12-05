// BANK OR BURN — keyboard and mouse state.
// Keys (from the design): W thrust, A/D turn, S brake, Space scan, F dock,
// M map, 1-3 buy refit, P pause, R new run, Esc close/pause, T time-skip
// while docked. Mouse: click plots a course, hover drives tooltips.
(function () {
  'use strict';

  var keys = {};
  var pressed = {};
  var mouse = { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0, down: false };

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

  // True only on the frame the key went down; consumed by endFrame().
  function wasPressed(k) {
    return !!pressed[k];
  }

  function consumeClick() {
    var c = mouse.clicked;
    mouse.clicked = false;
    return c;
  }

  function endFrame() {
    pressed = {};
    mouse.clicked = false;
  }

  BOB.core.input = {
    init: init,
    isDown: isDown,
    wasPressed: wasPressed,
    consumeClick: consumeClick,
    endFrame: endFrame,
    mouse: mouse,
    keys: keys
  };
})(typeof window !== 'undefined' ? window : globalThis);
