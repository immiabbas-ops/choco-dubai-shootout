/**
 * Canvas renderer — draws ball, product goalkeeper, aim guide, and particles.
 */
const Renderer = (() => {
  'use strict';

  let ctx = null;
  let width = 0;
  let height = 0;
  let productImg = null;
  let ballImg = null;
  let assetsReady = false;

  function init(canvas) {
    ctx = canvas.getContext('2d', { alpha: true });
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    return ctx;
  }

  let ballAspect = 1;

  function loadAssets(onReady) {
    let loaded = 0;
    const need = 2;
    const check = () => {
      if (++loaded >= need) {
        assetsReady = true;
        if (onReady) onReady();
      }
    };

    const productSrc = ProductStore.getSelected()
      ? ProductStore.getSelected().image
      : (PRODUCTS[0] && PRODUCTS[0].image);

    productImg = new Image();
    productImg.onload = check;
    productImg.onerror = check;
    productImg.src = productSrc || ASSETS.ball;

    ballImg = new Image();
    ballImg.onload = () => {
      ballAspect = ballImg.height / ballImg.width;
      check();
    };
    ballImg.onerror = check;
    ballImg.src = ASSETS.ball;
  }

  /** Swap goalkeeper product image */
  function loadProduct(src, onReady) {
    assetsReady = false;
    productImg = new Image();
    productImg.onload = () => {
      assetsReady = ballImg && ballImg.complete;
      if (onReady) onReady();
    };
    productImg.onerror = () => {
      if (onReady) onReady();
    };
    productImg.src = src;
  }

  function resize(canvas, w, h) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = w;
    height = h;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function clear() {
    ctx.clearRect(0, 0, width, height);
  }

  /** Ground shadow beneath ball */
  function drawBallShadow(cx, cy, radius, alpha, spread) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(spread || 1, 0.32);
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.88, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(0,0,0,${alpha || 0.32})`;
    ctx.fill();
    ctx.restore();
  }

  /** Draw football sprite (includes baked-in shadow) */
  function drawBall(ball, time, groundY) {
    if (!ballImg || !assetsReady) return;

    const r = Physics.getRadius(ball);
    const w = r * 2;

    if (!ball.active) {
      const bounce = Math.sin((time || 0) * 3.6) * 2;
      const breathe = 1 + Math.sin((time || 0) * 2) * 0.01;
      const bw = w * breathe;

      drawBallShadow(ball.x, ball.y + bw * 0.44 + bounce, r, 0.34, 1.05);
      ctx.drawImage(ballImg, ball.x - bw / 2, ball.y - bw / 2 + bounce, bw, bw);
      return;
    }

    // Light ground shadow while flying
    if (groundY != null) {
      const spread = 0.85 + (1 - ball.scale) * 0.35;
      drawBallShadow(ball.x, groundY, r * ball.scale, 0.12 + ball.scale * 0.1, spread);
    }

    const flyW = w * ball.scale;
    const flyH = flyW;
    ctx.save();
    ctx.translate(ball.x, ball.y);
    ctx.rotate(ball.rotation);
    ctx.drawImage(ballImg, -flyW / 2, -flyH / 2, flyW, flyH);
    ctx.restore();
  }

  /** Draw Choco Dubai product as goalkeeper (cropped to visible box) */
  function drawGoalkeeper(gk, time) {
    if (!productImg || !assetsReady) return;

    const bob = Math.sin((time || 0) * 3) * 1.2;
    const { x, y, width: w, height: h, diving, saved } = gk;
    const diveAngle = diving ? (gk.diveTargetX < gk.x ? -0.45 : 0.45) : 0;
    const diveDrop = diving ? 5 : 0;
    const crop = ProductStore.getSelectedCrop();
    const nw = productImg.naturalWidth;
    const nh = productImg.naturalHeight;
    const sx = nw * crop.x;
    const sy = nh * crop.y;
    const sw = nw * crop.w;
    const sh = nh * crop.h;

    ctx.save();
    ctx.translate(x + w / 2, y + h / 2 + bob + diveDrop);
    ctx.rotate(diveAngle);
    if (saved) ctx.scale(1.06, 0.94);

    // Ground shadow at feet
    ctx.beginPath();
    ctx.ellipse(0, h * 0.49, w * 0.40, h * 0.035, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fill();
    ctx.drawImage(productImg, sx, sy, sw, sh, -w / 2, -h / 2, w, h);

    if (saved) {
      ctx.strokeStyle = 'rgba(100, 200, 255, 0.7)';
      ctx.lineWidth = 3;
      ctx.strokeRect(-w / 2 - 2, -h / 2 - 2, w + 4, h + 4);
    }

    ctx.restore();
  }

  function drawAimGuide(ballX, ballY, dragDx, dragDy, ballRadius) {
    const len = Math.sqrt(dragDx * dragDx + dragDy * dragDy);
    if (len < 5) return;

    const power = Math.min(len, 110);
    const angle = Math.atan2(-dragDy, -dragDx);
    const offset = (ballRadius || 40) * 0.75;

    ctx.save();
    ctx.translate(ballX, ballY);
    ctx.rotate(angle);

    const grad = ctx.createLinearGradient(0, 0, power, 0);
    grad.addColorStop(0, 'rgba(255,255,255,0.85)');
    grad.addColorStop(1, 'rgba(255,230,80,0)');

    ctx.strokeStyle = grad;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(offset, 0);
    ctx.lineTo(offset + power, 0);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,230,80,0.9)';
    ctx.beginPath();
    const tip = offset + power;
    ctx.moveTo(tip + 8, 0);
    ctx.lineTo(tip - 4, -5);
    ctx.lineTo(tip - 4, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawGoalZone(zone, opacity) {
    ctx.save();
    ctx.strokeStyle = `rgba(255,255,255,${opacity || 0.12})`;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 4]);
    ctx.strokeRect(zone.x, zone.y, zone.width, zone.height);
    ctx.restore();
  }

  function drawNetRipple(x, y, progress) {
    if (progress <= 0 || progress >= 1) return;
    ctx.save();
    ctx.strokeStyle = `rgba(255,255,255,${(1 - progress) * 0.55})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, progress * 36, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  return {
    init, resize, clear, loadAssets, loadProduct,
    drawBall, drawGoalkeeper, drawAimGuide, drawGoalZone, drawNetRipple,
    get width() { return width; },
    get height() { return height; },
    get ready() { return assetsReady; }
  };
})();
