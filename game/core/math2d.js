// BANK OR BURN — small 2D math helpers. Pure functions, no state.
(function () {
  'use strict';

  function clamp(v, min, max) {
    if (v < min) return min;
    if (v > max) return max;
    return v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function distance(x1, y1, x2, y2) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    return Math.sqrt(dx * dx + dy * dy);
  }

  function angleTo(x1, y1, x2, y2) {
    return Math.atan2(y2 - y1, x2 - x1);
  }

  function angleDiff(a, b) {
    var d = b - a;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  }

  function add(a, b) {
    return { x: a.x + b.x, y: a.y + b.y };
  }

  function scale(v, s) {
    return { x: v.x * s, y: v.y * s };
  }

  function fromAngle(angle, length) {
    return { x: Math.cos(angle) * length, y: Math.sin(angle) * length };
  }

  function length(v) {
    return Math.sqrt(v.x * v.x + v.y * v.y);
  }

  function normalize(v) {
    var len = length(v);
    if (len === 0) return { x: 0, y: 0 };
    return { x: v.x / len, y: v.y / len };
  }

  function formatClock(totalSeconds) {
    var s = Math.max(0, Math.floor(totalSeconds));
    var m = Math.floor(s / 60);
    var r = s % 60;
    return (m < 10 ? '0' + m : '' + m) + ':' + (r < 10 ? '0' + r : '' + r);
  }

  function formatNumber(n) {
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  BOB.core.math2d = {
    clamp: clamp,
    lerp: lerp,
    distance: distance,
    angleTo: angleTo,
    angleDiff: angleDiff,
    add: add,
    scale: scale,
    fromAngle: fromAngle,
    length: length,
    normalize: normalize,
    formatClock: formatClock,
    formatNumber: formatNumber
  };
})(typeof window !== 'undefined' ? window : globalThis);
