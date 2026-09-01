(function() {
  function initCustomPrinting() {
    const container = document.querySelector('.custom-printing-widget');
    if (!container || container.dataset.initialized === 'true') return;
    container.dataset.initialized = 'true';

    const toggle = container.querySelector('#CustomPrintingToggle');
    const content = container.querySelector('.custom-printing-content');
    const textInput = container.querySelector('#CustomPrintingText');
    const fontSelect = container.querySelector('#CustomPrintingFont');
    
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
    const ratePerSqInch = parseFloat(container.dataset.rate) || 2;
    const minBaseFee = parseFloat(container.dataset.minFee) || 50;
    let currentFee = minBaseFee;

    let bundleId = 'print_' + Date.now();

    // Surcharge variant resolution
    let surchargeVariantId = container.dataset.surchargeVariantId || '';
    const surchargeHandle = container.dataset.surchargeHandle || 'customization-surcharge';

    if (!surchargeVariantId || surchargeVariantId === 'undefined' || surchargeVariantId.length < 5) {
      fetch(`/products/${surchargeHandle}.js`)
        .then(res => res.json())
        .then(data => {
          if (data && data.variants && data.variants.length > 0) {
            surchargeVariantId = data.variants[0].id;
            container.dataset.surchargeVariantId = surchargeVariantId;
          }
        })
        .catch(err => {
          console.warn('Could not auto-fetch customization surcharge variant:', err);
        });
    }

    function getProductForm() {
      return (
        document.querySelector('product-form form') ||
        document.querySelector('form[data-type="add-to-cart-form"]') ||
        document.querySelector('form[action*="/cart/add"]') ||
        container.closest('.bls__product-details-infor, .product-single__info, .product__info-container')?.querySelector('form')
      );
    }

    function syncHiddenFields() {
      const productForm = getProductForm();
      if (!productForm) return;

      let hiddenContainer = productForm.querySelector('.custom-printing-hidden-fields');
      if (hiddenContainer) {
        hiddenContainer.remove();
      }

      if (toggle && toggle.checked) {
        hiddenContainer = document.createElement('div');
        hiddenContainer.className = 'custom-printing-hidden-fields';
        hiddenContainer.style.display = 'none';

        const text = textInput ? textInput.value.trim() : '';
        const fontName = fontSelect && fontSelect.selectedOptions[0] ? (fontSelect.selectedOptions[0].dataset.fontName || fontSelect.selectedOptions[0].text) : 'Bold Sans';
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

        for (const [key, value] of Object.entries(properties)) {
          const input = document.createElement('input');
          input.type = 'hidden';
          input.name = `properties[${key}]`;
          input.value = value;
          hiddenContainer.appendChild(input);
        }

        productForm.appendChild(hiddenContainer);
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

    // Event Listeners for inputs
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
        if (widthInput) widthInput.value = selectedWidth;
        if (heightInput) heightInput.value = selectedHeight;
        updateLivePreview();
        updatePrice();
        syncHiddenFields();
      });
    });

    const handleCustomSize = () => {
      sizePresets.forEach(b => b.classList.remove('active'));
      selectedWidth = parseFloat(widthInput.value) || 2;
      selectedHeight = parseFloat(heightInput.value) || 2;
      updateLivePreview();
      updatePrice();
      syncHiddenFields();
    };

    if (widthInput) widthInput.addEventListener('input', handleCustomSize);
    if (heightInput) heightInput.addEventListener('input', handleCustomSize);

    function updatePrice() {
      const calculatedFee = (selectedWidth * selectedHeight) * ratePerSqInch;
      currentFee = Math.max(calculatedFee, minBaseFee);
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

    // Attach to product form submit / button
    const productForm = getProductForm();
    if (productForm) {
      // Validate on submit before ajax requests proceed
      productForm.addEventListener('submit', function(e) {
        if (toggle && toggle.checked) {
          const text = textInput ? textInput.value.trim() : '';
          if (!text) {
            e.preventDefault();
            e.stopImmediatePropagation();
            alert('Please enter your custom text or team name.');
            if (textInput) textInput.focus();
            const submitBtn = productForm.querySelector('[type="submit"], .add-cart-button');
            if (submitBtn) {
              submitBtn.removeAttribute('disabled');
              submitBtn.classList.remove('btn-loading');
            }
            return false;
          }

          syncHiddenFields();

          // If surcharge product is configured, add surcharge item to cart in parallel/background
          const resolvedVariantId = container.dataset.surchargeVariantId || surchargeVariantId;
          if (resolvedVariantId && currentFee > 0) {
            const productTitle = document.querySelector('.product-title, .product__title, h1.product-title, h1')?.innerText?.trim() || 'Customized Item';
            const feeItem = {
              id: Number(resolvedVariantId),
              quantity: Math.round(currentFee),
              properties: {
                '_bundle_id': bundleId,
                '_linked_to': text,
                'Customization For': productTitle
              }
            };

            fetch('/cart/add.js', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'X-Requested-With': 'XMLHttpRequest'
              },
              body: JSON.stringify({ items: [feeItem] })
            })
            .then(res => res.json())
            .then(data => {
              console.log('Customization surcharge added:', data);
              // Trigger cart update after slight delay to ensure both main item and surcharge are reflected
              setTimeout(() => {
                fetch('/cart.json')
                  .then(r => r.json())
                  .then(cart => {
                    document.querySelectorAll(".cart-count").forEach((el) => {
                      if (el.classList.contains('cart-count-drawer')) {
                        el.innerHTML = `(${cart.item_count})`;
                      } else {
                        el.innerHTML = cart.item_count;
                      }
                    });
                    if (document.querySelector("header-total-price")) {
                      document.querySelector("header-total-price").updateTotal(cart);
                    }
                  });
              }, 400);
            })
            .catch(err => {
              console.warn('Error adding surcharge to cart:', err);
            });
          }
        }
      }, true); // Use capture phase so validation happens before other submit handlers
    }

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

