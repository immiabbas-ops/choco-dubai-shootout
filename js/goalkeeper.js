/**
 * Goalkeeper AI — Choco Dubai product box patrols the goal mouth.
 */
const Goalkeeper = (() => {
  'use strict';

  function create(layout) {
    const p = layout.product;
    const bounds = layout.gkBounds;
    return {
      x: bounds.x + bounds.width / 2 - p.width / 2,
      y: p.y,
      width: p.width,
      height: p.height,
      direction: 1,
      speed: 120,
      bounds,
      diving: false,
      diveTargetX: 0,
      diveProgress: 0,
      diveDuration: 0.35,
      saved: false,
      saveAnimTime: 0
    };
  }

  function updateSize(gk, layout) {
    const p = layout.product;
    const bounds = layout.gkBounds;
    const centerX = gk.x + gk.width / 2;
    gk.bounds = bounds;
    gk.width = p.width;
    gk.height = p.height;
    gk.y = p.y;
    gk.x = Math.max(
      bounds.x + gk.width * 0.05,
      Math.min(centerX - gk.width / 2, bounds.x + bounds.width - gk.width * 1.05)
    );
  }

  function updatePatrol(gk, dt) {
    if (gk.diving || gk.saved) return;

    const margin = gk.width * 0.08;
    const left = gk.bounds.x + margin;
    const right = gk.bounds.x + gk.bounds.width - margin - gk.width;

    gk.x += gk.direction * gk.speed * dt;
    if (gk.x <= left) { gk.x = left; gk.direction = 1; }
    else if (gk.x >= right) { gk.x = right; gk.direction = -1; }
  }

  function dive(gk, ballX) {
    gk.diving = true;
    gk.diveProgress = 0;
    gk.diveTargetX = ballX - gk.width / 2;
    gk.saved = true;
    gk.saveAnimTime = 0;
  }

  function updateDive(gk, dt) {
    if (!gk.diving) return false;
    gk.diveProgress += dt / gk.diveDuration;
    const t = Math.min(1, gk.diveProgress);
    const ease = 1 - Math.pow(1 - t, 3);
    const startX = gk.x;
    gk.x = startX + (gk.diveTargetX - startX) * ease;
    gk.saveAnimTime += dt;
    return t >= 1;
  }

  function resetAfterSave(gk) {
    gk.diving = false;
    gk.saved = false;
    gk.diveProgress = 0;
    gk.saveAnimTime = 0;
    gk.x = gk.bounds.x + gk.bounds.width / 2 - gk.width / 2;
    gk.direction = 1;
  }

  function setSpeed(gk, speed) { gk.speed = speed; }

  function getHitbox(gk) {
    const w = gk.diving ? gk.width * 1.2 : gk.width;
    const h = gk.diving ? gk.height * 1.08 : gk.height;
    return {
      x: gk.x - (w - gk.width) / 2,
      y: gk.y - (h - gk.height) * 0.1,
      width: w,
      height: h
    };
  }

  function willBlock(gk, ballX, ballY, goalY, ballRadius) {
    const hb = getHitbox(gk);
    return Physics.circleRectCollision(ballX, ballY, ballRadius, hb.x, hb.y, hb.width, hb.height);
  }

  return { create, updateSize, updatePatrol, dive, updateDive, resetAfterSave, setSpeed, getHitbox, willBlock };
})();
