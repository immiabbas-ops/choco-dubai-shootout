/**
 * Layout calibration — mapped to the 576×1024 stadium background.
 */
const LayoutConfig = (() => {
  'use strict';

  const REGIONS = {
    goal:     { x: 0.222, y: 0.328, w: 0.556, h: 0.145, cx: 0.5, cy: 0.400 },
    goalTop:  0.399,  // crossbar / back of goal (576×1024 background)
    goalLine: 0.545,  // goal-post base on grass
    ball:     { w: 0.220, cx: 0.5, cy: 0.855 }
  };

  /** Size goalkeeper from goal-post height so every product looks proportional */
  function productSize(goalW, goalPostHeight, productAspect) {
    const aspect = productAspect || 1.52;
    const maxH = goalPostHeight * 0.85;
    const maxW = goalW * 0.38;

    let productH = maxH;
    let productW = productH / aspect;

    if (productW > maxW) {
      productW = maxW;
      productH = productW * aspect;
    }

    return { width: productW, height: productH };
  }

  function compute(w, h, goalWidthScale, productAspect) {
    const scale = goalWidthScale || 1;
    const goalW = REGIONS.goal.w * w * scale;
    const goalH = REGIONS.goal.h * h;
    const goalX = REGIONS.goal.cx * w - goalW / 2;
    const goalY = REGIONS.goal.y * h;
    const goalPostHeight = (REGIONS.goalLine - REGIONS.goalTop) * h;

    const { width: productW, height: productH } = productSize(
      goalW, goalPostHeight, productAspect
    );
    const ballR = (REGIONS.ball.w * w) / 2;

    return {
      ballStart: { x: REGIONS.ball.cx * w, y: REGIONS.ball.cy * h },
      ballRadius: ballR,
      goalZone: {
        x: goalX,
        y: goalY,
        width: goalW,
        height: goalH,
        centerX: REGIONS.goal.cx * w,
        lineY: goalY + goalH * 0.88
      },
      product: {
        x: REGIONS.goal.cx * w - productW / 2,
        y: REGIONS.goalLine * h - productH,
        width: productW,
        height: productH
      },
      gkBounds: {
        x: goalX,
        y: goalY,
        width: goalW,
        height: goalH
      },
      physics: {
        startY: REGIONS.ball.cy * h,
        goalY: REGIONS.goal.cy * h,
        startScale: 1,
        endScale: 0.38
      }
    };
  }

  return { REGIONS, compute };
})();
