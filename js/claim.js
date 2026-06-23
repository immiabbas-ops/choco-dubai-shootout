/**
 * Prize claim form — posts to local /api/claim (server.py) which emails etrade@kingdomdatesuae.com.
 */
const ClaimForm = (() => {
  'use strict';

  const API_ENDPOINT = '/api/claim';

  function validate({ fullName, phone, email }) {
    const errors = {};
    if (!fullName || fullName.trim().length < 2) {
      errors.fullName = 'Please enter your full name';
    }
    const phoneDigits = (phone || '').replace(/\D/g, '');
    if (phoneDigits.length < 7) {
      errors.phone = 'Please enter a valid phone number';
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = 'Please enter a valid email address';
    }
    return errors;
  }

  function showFieldError(id, message) {
    const el = document.getElementById(`error-${id}`);
    if (el) el.textContent = message || '';
  }

  function clearErrors() {
    ['fullName', 'phone', 'email'].forEach((id) => showFieldError(id, ''));
  }

  async function submit({ fullName, phone, email, productName, productId, goals, saves }) {
    const payload = {
      full_name: fullName.trim(),
      phone: phone.trim(),
      email: email.trim(),
      prize_product: productName,
      product_id: productId,
      goals_scored: goals,
      saves_blocked: saves
    };

    const res = await fetch(API_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json'
      },
      body: JSON.stringify(payload)
    });

    let data = {};
    try {
      data = await res.json();
    } catch (_) {
      throw new Error('Server error — make sure you run: python server.py');
    }

    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Submission failed');
    }

    return data;
  }

  function bindForm(onSuccess) {
    const form = document.getElementById('claim-form');
    const submitBtn = document.getElementById('claim-submit-btn');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearErrors();

      const fullName = document.getElementById('claim-name').value;
      const phone = document.getElementById('claim-phone').value;
      const email = document.getElementById('claim-email').value;

      const errors = validate({ fullName, phone, email });
      if (Object.keys(errors).length) {
        Object.entries(errors).forEach(([key, msg]) => showFieldError(key, msg));
        return;
      }

      const product = ProductStore.getSelected();
      if (!product) {
        showFieldError('fullName', 'No prize product selected. Please play again.');
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'SENDING…';

      try {
        await submit({
          fullName,
          phone,
          email,
          productName: product.name,
          productId: product.id,
          goals: Game.getStats().goals,
          saves: Game.getStats().saves
        });
        form.reset();
        if (onSuccess) onSuccess();
      } catch (err) {
        const msg = err && err.message
          ? err.message
          : 'Could not send. Run python server.py and try again.';
        showFieldError('email', msg);
        submitBtn.disabled = false;
        submitBtn.textContent = 'SUBMIT';
      }
    });
  }

  return { bindForm, validate };
})();
