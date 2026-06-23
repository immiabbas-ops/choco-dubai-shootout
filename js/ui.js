/**
 * UI flow — product selection, screens, and win gift presentation.
 */
const UI = (() => {
  'use strict';

  const SCREENS = [
    'select-screen',
    'start-screen',
    'win-screen',
    'claim-screen',
    'claim-success-screen',
    'lose-screen'
  ];

  function show(id) {
    SCREENS.forEach((screenId) => {
      const el = document.getElementById(screenId);
      if (el) el.classList.toggle('hidden', screenId !== id);
    });
  }

  function applyThumbScale(el, product) {
    if (!el) return;
    el.style.setProperty('--thumb-scale', ProductStore.getThumbScale(product));
  }

  function renderProductGrid() {
    const grid = document.getElementById('product-grid');
    const continueBtn = document.getElementById('select-continue-btn');
    if (!grid) return;

    grid.innerHTML = '';
    const products = ProductStore.getAll();

    products.forEach((product) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'product-card';
      card.dataset.id = product.id;
      card.innerHTML = `
        <span class="product-card__img-wrap" style="--thumb-scale:${product.thumbScale || 1}">
          <img src="${product.image}" alt="${product.name}" loading="lazy">
        </span>
        <span class="product-card__name">${product.name}</span>
      `;

      card.addEventListener('click', () => {
        ProductStore.select(product.id);
        grid.querySelectorAll('.product-card').forEach((c) => {
          c.classList.toggle('selected', c.dataset.id === product.id);
        });
        if (continueBtn) continueBtn.disabled = false;
        updateSelectedPreview(product);
      });

      grid.appendChild(card);
    });

    if (continueBtn) continueBtn.disabled = true;
  }

  function updateSelectedPreview(product) {
    const preview = document.getElementById('selected-product-preview');
    const nameEl = document.getElementById('selected-product-name');
    if (preview) preview.src = product.image;
    applyThumbScale(preview, product);
    if (nameEl) nameEl.textContent = product.name;
  }

  function updateWinScreen(product) {
    const img = document.getElementById('win-product-img');
    const prizeText = document.getElementById('win-prize-text');
    if (img && product) {
      img.src = product.image;
      applyThumbScale(img, product);
    }
    if (prizeText && product) {
      prizeText.innerHTML =
        `You won <strong>${product.name}</strong> as a gift from Choco Dubai!`;
    }
  }

  function updateClaimScreen(product) {
    const img = document.getElementById('claim-product-img');
    const label = document.getElementById('claim-product-label');
    if (img && product) {
      img.src = product.image;
      applyThumbScale(img, product);
    }
    if (label && product) label.textContent = product.name;
  }

  function goToProductSelect() {
    ProductStore.clear();
    renderProductGrid();
    document.getElementById('selected-product-preview')?.removeAttribute('src');
    const nameEl = document.getElementById('selected-product-name');
    if (nameEl) nameEl.textContent = '';
    show('select-screen');
  }

  function goToStart() {
    const product = ProductStore.getSelected();
    if (!product) {
      goToProductSelect();
      return;
    }
    updateSelectedPreview(product);
    show('start-screen');
  }

  function goToClaim() {
    const product = ProductStore.getSelected();
    updateClaimScreen(product);
    const submitBtn = document.getElementById('claim-submit-btn');
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = 'SUBMIT';
    }
    show('claim-screen');
  }

  function goToClaimSuccess() {
    show('claim-success-screen');
  }

  function init() {
    renderProductGrid();

    document.getElementById('select-continue-btn')?.addEventListener('click', () => {
      const product = ProductStore.getSelected();
      if (!product) return;
      Renderer.loadProduct(product.image, () => goToStart());
    });

    document.getElementById('select-back-btn')?.addEventListener('click', goToProductSelect);

    document.getElementById('claim-gift-btn')?.addEventListener('click', goToClaim);

    document.getElementById('claim-success-done-btn')?.addEventListener('click', goToProductSelect);

    ClaimForm.bindForm(goToClaimSuccess);

    show('select-screen');
  }

  return {
    init,
    show,
    goToProductSelect,
    goToStart,
    goToClaim,
    updateWinScreen,
    updateSelectedPreview
  };
})();
