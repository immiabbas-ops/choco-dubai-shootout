/**
 * Ball physics engine — curved trajectory with perspective scaling.
 * Uses screen-space coordinates (y increases downward).
 */
const Physics = (() => {
  'use strict';

  /** Create a ball at the penalty spot */
  function createBall(x, y, radius) {
    return {
      x,
      y,
      vx: 0,
      vy: 0,
      curve: 0,
      rotation: 0,
      spin: 0,
      scale: 1,
      active: false,
      radius: radius || 40
    };
  }

  /**
   * Launch ball from drag vector.
   * @param {object} ball
   * @param {number} dragDx - horizontal drag (positive = dragged right)
   * @param {number} dragDy - vertical drag (positive = dragged down)
   * @param {number} powerMultiplier - difficulty speed boost
   */
  function launch(ball, dragDx, dragDy, powerMultiplier) {
    const dragLen = Math.sqrt(dragDx * dragDx + dragDy * dragDy);
    if (dragLen < 8) return false;

    // Shot direction is opposite to drag (pull back to shoot forward)
    const dirX = -dragDx / dragLen;
    const dirY = -dragDy / dragLen;

    const power = Math.min(dragLen * 0.14, 18) * powerMultiplier;
    const baseSpeed = 7.5 * powerMultiplier;

    ball.vx = dirX * power * 0.55;
    ball.vy = dirY * baseSpeed;
    ball.curve = dirX * 0.35 * powerMultiplier;
    ball.spin = dirX * 0.25;
    ball.active = true;
    ball.rotation = 0;

    return true;
  }

  /**
   * Update ball position each frame.
   * @param {object} ball
   * @param {number} dt - delta time in seconds (capped)
   * @param {object} bounds - { startY, goalY, startScale, endScale }
   */
  function update(ball, dt, bounds) {
    if (!ball.active) return;

    // Apply curve (spin drift)
    ball.vx += ball.curve * dt * 2.2;

    // Slight deceleration on lateral for realism
    ball.vx *= (1 - 0.3 * dt);

    // Forward motion with gentle arc (gravity pulls vy toward goal)
    const arcGravity = 1.8;
    if (ball.vy < 0) {
      ball.vy -= arcGravity * dt * 0.3;
    }

    ball.x += ball.vx * 60 * dt;
    ball.y += ball.vy * 60 * dt;
    ball.rotation += ball.spin * 60 * dt;

    // Perspective scale: ball shrinks as it approaches goal
    const totalDist = bounds.startY - bounds.goalY;
    const traveled = bounds.startY - ball.y;
    const progress = Math.max(0, Math.min(1, traveled / totalDist));
    ball.scale = bounds.startScale + (bounds.endScale - bounds.startScale) * progress;

    return progress;
  }

  /** Reset ball to starting position */
  function reset(ball, x, y) {
    ball.x = x;
    ball.y = y;
    ball.vx = 0;
    ball.vy = 0;
    ball.curve = 0;
    ball.rotation = 0;
    ball.spin = 0;
    ball.scale = 1;
    ball.active = false;
  }

  /** Get effective collision radius with perspective */
  function getRadius(ball) {
    return ball.radius * ball.scale;
  }

  /** Check if ball has passed the goal line */
  function passedGoalLine(ball, goalY) {
    return ball.y <= goalY;
  }

  /** Check circle-rect collision */
  function circleRectCollision(cx, cy, radius, rx, ry, rw, rh) {
    const closestX = Math.max(rx, Math.min(cx, rx + rw));
    const closestY = Math.max(ry, Math.min(cy, ry + rh));
    const dx = cx - closestX;
    const dy = cy - closestY;
    return (dx * dx + dy * dy) < (radius * radius);
  }

  return { createBall, launch, update, reset, getRadius, passedGoalLine, circleRectCollision };
})();
