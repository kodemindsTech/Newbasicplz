(function() {
  function initCustomPrinting() {
    const container = document.querySelector('.custom-printing-widget');
    if (!container || container.dataset.initialized === 'true') return;
    container.dataset.initialized = 'true';

    const toggle = container.querySelector('#CustomPrintingToggle');
    const content = container.querySelector('.custom-printing-content');
    const textInput = container.querySelector('#CustomPrintingText');
    const fontSelect = container.querySelector('#CustomPrintingFont');
    const propsHolder = container.querySelector('.custom-printing-properties-holder');
    
    // Placement badges
    const placements = container.querySelectorAll('.custom-printing-badge[data-placement]');
    let selectedPlacement = 'Chest Front';
    
    // Color buttons
    const colors = container.querySelectorAll('.custom-printing-color-btn');
    let selectedColor = '#ffffff';
    let selectedColorName = 'White';

    // Size presets & inputs
    const sizePresets = container.querySelectorAll('.custom-printing-preset-btn');
    const widthInput = container.querySelector('#CustomPrintingWidth');
    const heightInput = container.querySelector('#CustomPrintingHeight');
    let selectedWidth = 2;
    let selectedHeight = 4;

    const pricePreview = container.querySelector('#CustomPrintingPricePreview');

    // Variants Mapping
    const VARIANTS = {
      small: { id: 50010503446770, price: 50, name: '2"x4"' },
      medium: { id: 50010503479538, price: 80, name: '3"x8"' },
      large: { id: 50010503512306, price: 100, name: '4"x10"' }
    };

    let selectedVariantId = VARIANTS.small.id;
    let currentFee = VARIANTS.small.price;
    let bundleId = 'print_' + Date.now();

    function getAllProductForms() {
      return document.querySelectorAll(
        'product-form form, form[data-type="add-to-cart-form"], form[action*="/cart/add"], .bls__product-details-infor form'
      );
    }

    function getSelectedFontName() {
      if (fontSelect && fontSelect.selectedOptions && fontSelect.selectedOptions[0]) {
        return fontSelect.selectedOptions[0].dataset.fontName || fontSelect.selectedOptions[0].text;
      }
      return 'Bold Sans';
    }

    function getProductTitle() {
      return (
        document.querySelector('.product-title, .product__title, h1.product-title, h1')?.innerText?.trim() ||
        'Custom Item'
      );
    }

    function syncHiddenFields() {
      const forms = getAllProductForms();
      
      forms.forEach(form => {
        const oldHidden = form.querySelector('.custom-printing-hidden-fields');
        if (oldHidden) oldHidden.remove();
      });

      if (propsHolder) propsHolder.innerHTML = '';

      if (toggle && toggle.checked) {
        const text = textInput ? textInput.value.trim() : '';
        const fontName = getSelectedFontName();
        const dims = `${selectedWidth} x ${selectedHeight} inches`;

        const properties = {
          'Custom Text': text || 'Pending Text',
          'Placement': selectedPlacement,
          'Font Style': fontName,
          'Print Color': selectedColorName,
          'Dimensions': dims,
          'Customization Fee': `₹${currentFee.toFixed(2)}`,
          '_bundle_id': bundleId
        };

        forms.forEach(form => {
          const hiddenContainer = document.createElement('div');
          hiddenContainer.className = 'custom-printing-hidden-fields';
          hiddenContainer.style.display = 'none';

          for (const [key, value] of Object.entries(properties)) {
            const input = document.createElement('input');
            input.type = 'hidden';
            input.name = `properties[${key}]`;
            input.value = value;
            hiddenContainer.appendChild(input);
          }
          form.appendChild(hiddenContainer);
        });

        if (propsHolder) {
          for (const [key, value] of Object.entries(properties)) {
            const propEl = document.createElement('product-property');
            const input = document.createElement('input');
            input.type = 'hidden';
            input.className = 'text';
            input.name = `properties[${key}]`;
            input.value = value;
            propEl.appendChild(input);
            propsHolder.appendChild(propEl);
          }
        }
      }
    }

    // Toggle widget visibility
    if (toggle) {
      toggle.addEventListener('change', (e) => {
        if (e.target.checked) {
          if (content) content.classList.add('active');
          bundleId = 'print_' + Date.now();
          updatePrice();
          updateLivePreview();
          syncHiddenFields();
        } else {
          if (content) content.classList.remove('active');
          removeLivePreview();
          syncHiddenFields();
        }
      });
    }

    if (textInput) {
      textInput.addEventListener('input', () => {
        updateLivePreview();
        syncHiddenFields();
      });
    }

    if (fontSelect) {
      fontSelect.addEventListener('change', () => {
        updateLivePreview();
        syncHiddenFields();
      });
    }

    placements.forEach(btn => {
      btn.addEventListener('click', (e) => {
        placements.forEach(b => b.classList.remove('active'));
        e.currentTarget.classList.add('active');
        selectedPlacement = e.currentTarget.dataset.placement;
        updateLivePreview();
        syncHiddenFields();
      });
    });

    colors.forEach(btn => {
      btn.addEventListener('click', (e) => {
        colors.forEach(b => b.classList.remove('active'));
        e.currentTarget.classList.add('active');
        selectedColor = e.currentTarget.dataset.color || '#ffffff';
        selectedColorName = e.currentTarget.dataset.colorName || e.currentTarget.title || selectedColor;
        updateLivePreview();
        syncHiddenFields();
      });
    });

    sizePresets.forEach(btn => {
      btn.addEventListener('click', (e) => {
        sizePresets.forEach(b => b.classList.remove('active'));
        e.currentTarget.classList.add('active');
        selectedWidth = parseFloat(e.currentTarget.dataset.w) || 2;
        selectedHeight = parseFloat(e.currentTarget.dataset.h) || 4;
        selectedVariantId = Number(e.currentTarget.dataset.variantId) || VARIANTS.small.id;
        currentFee = parseFloat(e.currentTarget.dataset.price) || 50;

        if (widthInput) widthInput.value = selectedWidth;
        if (heightInput) heightInput.value = selectedHeight;

        if (pricePreview) {
          pricePreview.innerHTML = `+ ₹${currentFee.toFixed(2)}`;
        }

        updateLivePreview();
        syncHiddenFields();
      });
    });

    const handleCustomSize = () => {
      sizePresets.forEach(b => b.classList.remove('active'));
      selectedWidth = parseFloat(widthInput.value) || 2;
      selectedHeight = parseFloat(heightInput.value) || 2;
      
      const area = selectedWidth * selectedHeight;
      if (area <= 12) {
        selectedVariantId = VARIANTS.small.id;
        currentFee = VARIANTS.small.price;
      } else if (area <= 28) {
        selectedVariantId = VARIANTS.medium.id;
        currentFee = VARIANTS.medium.price;
      } else {
        selectedVariantId = VARIANTS.large.id;
        currentFee = VARIANTS.large.price;
      }

      if (pricePreview) {
        pricePreview.innerHTML = `+ ₹${currentFee.toFixed(2)}`;
      }

      updateLivePreview();
      syncHiddenFields();
    };

    if (widthInput) widthInput.addEventListener('input', handleCustomSize);
    if (heightInput) heightInput.addEventListener('input', handleCustomSize);

    function updatePrice() {
      if (pricePreview) {
        pricePreview.innerHTML = `+ ₹${currentFee.toFixed(2)}`;
      }
    }

    function updateLivePreview() {
      const mediaContainer = document.querySelector('.product__media, .product-single__media, .product-gallery__image, .bls__product-main-media, .bls__product-media');
      if (!mediaContainer) return;

      let overlayContainer = mediaContainer.querySelector('.custom-printing-overlay-container');
      if (!overlayContainer) {
        overlayContainer = document.createElement('div');
        overlayContainer.className = 'custom-printing-overlay-container';
        mediaContainer.style.position = 'relative';
        mediaContainer.appendChild(overlayContainer);
      }

      let overlayText = overlayContainer.querySelector('.custom-printing-overlay-text');
      if (!overlayText) {
        overlayText = document.createElement('div');
        overlayText.className = 'custom-printing-overlay-text active';
        overlayContainer.appendChild(overlayText);
      }

      const text = (textInput && textInput.value.trim()) ? textInput.value.trim() : 'Your Text';
      const font = fontSelect ? fontSelect.value : 'sans-serif';

      overlayText.innerText = text;
      overlayText.style.fontFamily = font;
      overlayText.style.color = selectedColor;
      
      const scaleFactor = 10; 
      overlayText.style.width = `${selectedWidth * scaleFactor}px`;
      overlayText.style.height = `${selectedHeight * scaleFactor}px`;
      overlayText.style.fontSize = `${(selectedHeight * scaleFactor) * 0.7}px`;

      if (selectedPlacement === 'Chest Front') {
        overlayText.style.top = '30%';
        overlayText.style.left = '50%';
        overlayText.style.transform = 'translate(-50%, -50%)';
      } else if (selectedPlacement === 'Upper Back') {
        overlayText.style.top = '25%';
        overlayText.style.left = '50%';
        overlayText.style.transform = 'translate(-50%, -50%)';
      } else if (selectedPlacement === 'Lower Back') {
        overlayText.style.top = '75%';
        overlayText.style.left = '50%';
        overlayText.style.transform = 'translate(-50%, -50%)';
      } else if (selectedPlacement === 'Sleeve') {
        overlayText.style.top = '40%';
        overlayText.style.left = '20%';
        overlayText.style.transform = 'translate(-50%, -50%)';
      }
    }

    function removeLivePreview() {
      const overlayContainers = document.querySelectorAll('.custom-printing-overlay-container');
      overlayContainers.forEach(el => el.remove());
    }

    // Attach to all product forms on page
    const productForms = getAllProductForms();
    productForms.forEach(form => {
      form.addEventListener('submit', function(e) {
        if (toggle && toggle.checked) {
          const text = textInput ? textInput.value.trim() : '';
          if (!text) {
            e.preventDefault();
            e.stopImmediatePropagation();
            alert('Please enter your custom text or team name.');
            if (textInput) textInput.focus();
            const submitBtn = form.querySelector('[type="submit"], .add-cart-button');
            if (submitBtn) {
              submitBtn.removeAttribute('disabled');
              submitBtn.classList.remove('btn-loading');
            }
            return false;
          }

          // ATOMIC MULTI-ITEM ADD TO CART
          e.preventDefault();
          e.stopImmediatePropagation();

          const mainVariantInput = form.querySelector('[name="id"]');
          const mainVariantId = mainVariantInput ? mainVariantInput.value : '';
          const mainQtyInput = form.querySelector('[name="quantity"]');
          const mainQuantity = mainQtyInput ? (parseInt(mainQtyInput.value) || 1) : 1;

          const submitBtn = form.querySelector('[type="submit"], .add-cart-button');
          if (submitBtn) {
            submitBtn.setAttribute('disabled', 'true');
            submitBtn.classList.add('btn-loading');
          }

          const productTitle = getProductTitle();
          const fontName = getSelectedFontName();
          const dims = `${selectedWidth} x ${selectedHeight} inches`;

          const cart = document.querySelector('cart-notification') || document.querySelector('cart-drawer');

          const payload = {
            items: [
              {
                id: Number(mainVariantId),
                quantity: mainQuantity,
                properties: {
                  'Custom Text': text,
                  'Placement': selectedPlacement,
                  'Font Style': fontName,
                  'Print Color': selectedColorName,
                  'Dimensions': dims,
                  'Customization Fee': `₹${currentFee.toFixed(2)}`,
                  '_bundle_id': bundleId
                }
              },
              {
                id: Number(selectedVariantId),
                quantity: 1,
                properties: {
                  'Customized Item': productTitle,
                  'Custom Text': text,
                  'Placement': selectedPlacement,
                  'Font Style': fontName,
                  'Print Color': selectedColorName,
                  'Dimensions': dims,
                  'Customization Fee': `₹${currentFee.toFixed(2)}`,
                  '_bundle_id': bundleId
                }
              }
            ]
          };

          if (cart && typeof cart.getSectionsToRender === 'function') {
            payload.sections = cart.getSectionsToRender().map(s => s.id);
            payload.sections_url = window.location.pathname;
          }

          // Complete Customization Note for Order Note
          const orderNoteText = `[Customization] Item: ${productTitle} | Text: "${text}" | Placement: ${selectedPlacement} | Font: ${fontName} | Color: ${selectedColorName} | Size: ${dims} | Fee: ₹${currentFee.toFixed(2)}`;

          // 1. Update cart note
          fetch('/cart/update.js', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Requested-With': 'XMLHttpRequest'
            },
            body: JSON.stringify({ note: orderNoteText })
          }).catch(e => console.warn('Cart note update:', e));

          // 2. Add both items simultaneously
          fetch('/cart/add.js', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Requested-With': 'XMLHttpRequest'
            },
            body: JSON.stringify(payload)
          })
          .then(res => res.json())
          .then(parsedState => {
            console.log('Both customized product and surcharge added:', parsedState);

            fetch('/cart.json')
              .then(r => r.json())
              .then(cartData => {
                if (cartData.item_count !== undefined) {
                  document.querySelectorAll(".cart-count").forEach((el) => {
                    if (el.classList.contains('cart-count-drawer')) {
                      el.innerHTML = `(${cartData.item_count})`;
                    } else {
                      el.innerHTML = cartData.item_count;
                    }
                  });
                  if (document.querySelector("header-total-price")) {
                    document.querySelector("header-total-price").updateTotal(cartData);
                  }
                  const cart_free_ship = document.querySelector("free-ship-progress-bar");
                  if (cart_free_ship) {
                    cart_free_ship.init(cartData.items_subtotal_price);
                  }
                }
              });

            if (cart && parsedState.sections) {
              cart.getSectionsToRender().forEach((section) => {
                const elementToReplace = document.getElementById(section.id);
                if (elementToReplace && parsedState.sections[section.id]) {
                  const html = new DOMParser().parseFromString(
                    parsedState.sections[section.id],
                    "text/html"
                  );
                  const miniCartInner = html.querySelector("#form-mini-cart");
                  if (miniCartInner) {
                    elementToReplace.innerHTML = miniCartInner.innerHTML;
                  }
                  const countdown = cart.querySelector(".cart-countdown-time");
                  const html_countdown = html.querySelector(".cart-countdown-time");
                  if (countdown && html_countdown) {
                    countdown.innerHTML = html_countdown.innerHTML;
                    if (typeof cart.countdownTimer === 'function') cart.countdownTimer();
                  }
                }
              });
              if (typeof cart.cartAction === 'function') cart.cartAction();
              if (typeof cart.open === 'function') cart.open();
            }
          })
          .catch(err => {
            console.error('Error adding items to cart:', err);
          })
          .finally(() => {
            if (submitBtn) {
              submitBtn.removeAttribute('disabled');
              submitBtn.classList.remove('btn-loading');
            }
          });
        }
      }, true); // Use capture phase
    });

    // Initial sync
    if (toggle && toggle.checked) {
      updatePrice();
      updateLivePreview();
      syncHiddenFields();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCustomPrinting);
  } else {
    initCustomPrinting();
  }

  // Support Shopify theme editor reloads
  document.addEventListener('shopify:section:load', initCustomPrinting);
})();


