document.addEventListener('DOMContentLoaded', () => {
  const container = document.querySelector('.custom-printing-widget');
  if (!container) return;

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

  // Size presets & inputs
  const sizePresets = container.querySelectorAll('.custom-printing-preset-btn');
  const widthInput = container.querySelector('#CustomPrintingWidth');
  const heightInput = container.querySelector('#CustomPrintingHeight');
  let selectedWidth = 2;
  let selectedHeight = 4;

  const pricePreview = container.querySelector('#CustomPrintingPricePreview');
  const ratePerSqInch = parseFloat(container.dataset.rate) || 2;
  const minBaseFee = parseFloat(container.dataset.minFee) || 50;
  let currentFee = 0;

  // Toggle widget visibility
  toggle.addEventListener('change', (e) => {
    if (e.target.checked) {
      content.classList.add('active');
      updateLivePreview();
      updatePrice();
    } else {
      content.classList.remove('active');
      removeLivePreview();
      currentFee = 0;
    }
  });

  // Event Listeners for settings
  textInput.addEventListener('input', () => {
    updateLivePreview();
  });

  fontSelect.addEventListener('change', () => {
    updateLivePreview();
  });

  placements.forEach(btn => {
    btn.addEventListener('click', (e) => {
      placements.forEach(b => b.classList.remove('active'));
      e.target.classList.add('active');
      selectedPlacement = e.target.dataset.placement;
      updateLivePreview();
    });
  });

  colors.forEach(btn => {
    btn.addEventListener('click', (e) => {
      colors.forEach(b => b.classList.remove('active'));
      e.target.classList.add('active');
      selectedColor = e.target.dataset.color;
      updateLivePreview();
    });
  });

  sizePresets.forEach(btn => {
    btn.addEventListener('click', (e) => {
      sizePresets.forEach(b => b.classList.remove('active'));
      e.target.classList.add('active');
      selectedWidth = parseFloat(e.target.dataset.w);
      selectedHeight = parseFloat(e.target.dataset.h);
      widthInput.value = selectedWidth;
      heightInput.value = selectedHeight;
      updateLivePreview();
      updatePrice();
    });
  });

  const handleCustomSize = () => {
    sizePresets.forEach(b => b.classList.remove('active'));
    selectedWidth = parseFloat(widthInput.value) || 2;
    selectedHeight = parseFloat(heightInput.value) || 2;
    updateLivePreview();
    updatePrice();
  };

  widthInput.addEventListener('input', handleCustomSize);
  heightInput.addEventListener('input', handleCustomSize);

  function updatePrice() {
    let calculatedFee = (selectedWidth * selectedHeight) * ratePerSqInch;
    currentFee = Math.max(calculatedFee, minBaseFee);
    
    // Format the currency properly based on Shopify settings if possible, otherwise hardcoded to INR format here
    pricePreview.innerHTML = `+ ₹${currentFee.toFixed(2)}`;
  }

  function updateLivePreview() {
    // Find the main product image in the DOM - this depends heavily on the theme's structure
    // We assume the theme has an image wrapper with class .product__media or similar
    const mediaContainer = document.querySelector('.product__media, .product-single__media, .product-gallery__image');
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

    const text = textInput.value.trim() || 'Your Text';
    const font = fontSelect.value;

    overlayText.innerText = text;
    overlayText.style.fontFamily = font;
    overlayText.style.color = selectedColor;
    
    // Approximate scaling for preview based on dimensions
    // We assume 1 inch is approx 10px just for a simple visual representation
    const scaleFactor = 10; 
    overlayText.style.width = `${selectedWidth * scaleFactor}px`;
    overlayText.style.height = `${selectedHeight * scaleFactor}px`;
    overlayText.style.fontSize = `${(selectedHeight * scaleFactor) * 0.7}px`;

    // Position based on selectedPlacement
    // Simple positioning logic for preview
    if (selectedPlacement === 'Chest Front') {
      overlayText.style.top = '30%';
    } else if (selectedPlacement === 'Upper Back') {
      overlayText.style.top = '25%';
    } else if (selectedPlacement === 'Lower Back') {
      overlayText.style.top = '75%';
    } else if (selectedPlacement === 'Sleeve') {
      overlayText.style.top = '40%';
      overlayText.style.left = '15%'; // approximate left sleeve
    }
  }

  function removeLivePreview() {
    const overlayContainers = document.querySelectorAll('.custom-printing-overlay-container');
    overlayContainers.forEach(el => el.remove());
  }

  // Intercept Form Submission (AJAX Cart)
  const productForm = document.querySelector('form[action="/cart/add"]');
  if (productForm) {
    productForm.addEventListener('submit', function(e) {
      if (toggle.checked) {
        // Here we inject the line item properties into the form before it submits
        
        const text = textInput.value.trim();
        const font = fontSelect.value;
        const dims = `${selectedWidth} x ${selectedHeight} inches`;
        
        if (!text) {
          e.preventDefault();
          alert('Please enter your custom text.');
          return false;
        }

        // Add hidden inputs to the form for properties
        const appendHiddenInput = (name, value) => {
          let existing = productForm.querySelector(`input[name="properties[${name}]"]`);
          if (!existing) {
            existing = document.createElement('input');
            existing.type = 'hidden';
            existing.name = `properties[${name}]`;
            productForm.appendChild(existing);
          }
          existing.value = value;
        };

        const bundleId = 'print_' + Date.now();
        
        appendHiddenInput('_bundle_id', bundleId);
        appendHiddenInput('Custom Text', text);
        appendHiddenInput('Font Style', font);
        appendHiddenInput('Print Color', selectedColor);
        appendHiddenInput('Placement', selectedPlacement);
        appendHiddenInput('Dimensions', dims);

        // Note: For adding the Customization Surcharge product dynamically, we'd ideally
        // use fetch('/cart/add.js') to add both the main product and the fee product.
        // If the theme handles AJAX carts automatically on submit, adding the fee product
        // will require overriding the default cart behavior or hooking into it.
        // 
        // For this native JS implementation: we need the Variant ID of the "Customization Surcharge" product.
        const surchargeVariantId = container.dataset.surchargeVariantId;
        
        if (surchargeVariantId && currentFee > 0) {
           e.preventDefault(); // Stop default submit
           
           // We will send a fetch request with multiple items
           const formData = new FormData(productForm);
           const mainItem = {
              id: formData.get('id'),
              quantity: formData.get('quantity') || 1,
              properties: {
                 '_bundle_id': bundleId,
                 'Custom Text': text,
                 'Font Style': font,
                 'Print Color': selectedColor,
                 'Placement': selectedPlacement,
                 'Dimensions': dims
              }
           };

           const feeItem = {
              id: surchargeVariantId,
              quantity: Math.round(currentFee), // adding quantity = fee amount
              properties: {
                 '_bundle_id': bundleId,
                 '_linked_to': text
              }
           };

           fetch(window.Shopify.routes.root + 'cart/add.js', {
             method: 'POST',
             headers: {
               'Content-Type': 'application/json'
             },
             body: JSON.stringify({ items: [mainItem, feeItem] })
           })
           .then(response => {
             // Theme specific code to open mini-cart or redirect
             window.location.href = '/cart';
           })
           .catch((error) => {
             console.error('Error adding customization to cart:', error);
           });
        }
      }
    });
  }
});
