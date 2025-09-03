// Set current year in footer
document.addEventListener('DOMContentLoaded', function() {
  const yearElement = document.getElementById('year');
  if (yearElement) {
    yearElement.textContent = new Date().getFullYear();
  }
});

// Shopping cart functionality (updated for integration with cart.html)
class MainPageCart {
  constructor() {
    this.cart = this.loadCart();
    this.init();
  }

  init() {
    this.updateCartDisplay();
    this.setupEventListeners();
  }

  loadCart() {
    try {
      const cartData = localStorage.getItem('rbrm_cart');
      return cartData ? JSON.parse(cartData) : [];
    } catch (error) {
      console.error('Error loading cart:', error);
      return [];
    }
  }

  saveCart() {
    try {
      localStorage.setItem('rbrm_cart', JSON.stringify(this.cart));
      this.dispatchCartUpdate();
    } catch (error) {
      console.error('Error saving cart:', error);
    }
  }

  dispatchCartUpdate() {
    const event = new CustomEvent('cartUpdated', {
      detail: { cart: this.cart, count: this.getTotalItems() }
    });
    window.dispatchEvent(event);
  }

  getTotalItems() {
    return this.cart.reduce((total, item) => total + item.quantity, 0);
  }

  addToCart(productName, price, image) {
    const existingItem = this.cart.find(item => item.name === productName);
    
    if (existingItem) {
      existingItem.quantity += 1;
    } else {
      this.cart.push({
        name: productName,
        price: price,
        image: image,
        quantity: 1,
        id: Date.now() + Math.random()
      });
    }
    
    this.saveCart();
    this.updateCartDisplay();
    this.showCartNotification(productName);
  }

  updateCartDisplay() {
    const cartTotal = this.cart.reduce((total, item) => total + (item.price * item.quantity), 0);
    const cartCount = this.getTotalItems();
    
    // Update cart count in header if cart link exists
    const cartCountElement = document.getElementById('cart-count');
    if (cartCountElement) {
      cartCountElement.textContent = cartCount;
    }
    
    console.log(`Cart items: ${cartCount}, Total: ₱${cartTotal.toLocaleString()}`);
  }

  showCartNotification(productName) {
    const notification = document.createElement('div');
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: linear-gradient(90deg, var(--accent3), var(--accent4));
      color: #06121a;
      padding: 15px 20px;
      border-radius: 10px;
      font-weight: 600;
      z-index: 1000;
      box-shadow: 0 4px 20px rgba(0,0,0,0.3);
      animation: slideInRight 0.3s ease;
      max-width: 300px;
      cursor: pointer;
    `;
    
    notification.innerHTML = `
      <div>✅ ${productName} added to cart!</div>
      <div style="font-size: 12px; margin-top: 5px; opacity: 0.8;">Click to view cart</div>
    `;
    
    notification.addEventListener('click', () => {
      window.location.href = 'cart.html';
    });
    
    document.body.appendChild(notification);
    
    // Add CSS animation
    const style = document.createElement('style');
    style.textContent = `
      @keyframes slideInRight {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
      }
      @keyframes slideOutRight {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
      }
    `;
    document.head.appendChild(style);
    
    // Remove notification after 4 seconds
    setTimeout(() => {
      notification.style.animation = 'slideOutRight 0.3s ease';
      setTimeout(() => {
        if (notification.parentNode) {
          document.body.removeChild(notification);
        }
      }, 300);
    }, 4000);
  }

  setupEventListeners() {
    // Listen for cart updates from cart page
    window.addEventListener('cartUpdated', (e) => {
      this.cart = e.detail.cart;
      this.updateCartDisplay();
    });
  }
}

// Initialize main page cart
let mainCart;

// Initialize cart functionality for Add to Cart buttons
function initCartButtons() {
  const cartButtons = document.querySelectorAll('.btn.cart:not([disabled])');
  
  cartButtons.forEach(button => {
    button.addEventListener('click', function(e) {
      e.preventDefault();
      
      const productCard = this.closest('.product-card');
      const productName = productCard.querySelector('.product-title').textContent;
      const priceElement = productCard.querySelector('.price-amount');
      const price = parseFloat(priceElement.textContent.replace(/,/g, ''));
      const imageElement = productCard.querySelector('.product-image');
      const image = imageElement && imageElement.style.display !== 'none' ? imageElement.src : null;
      
      mainCart.addToCart(productName, price, image);
      
      // Add visual feedback to button
      const originalText = this.textContent;
      this.textContent = 'Added!';
      this.style.background = 'linear-gradient(90deg, var(--accent3), var(--accent3))';
      this.disabled = true;
      
      setTimeout(() => {
        this.textContent = originalText;
        this.style.background = '';
        this.disabled = false;
      }, 1500);
    });
  });
}

// Animate color swatches in home section
function animateSwatches() {
  const swatches = document.querySelectorAll('.swatch');
  let currentIndex = 0;
  
  setInterval(() => {
    // Remove pulse class from all swatches
    swatches.forEach(swatch => swatch.classList.remove('pulse'));
    
    // Add pulse class to current swatch
    if (swatches[currentIndex]) {
      swatches[currentIndex].classList.add('pulse');
    }
    
    // Move to next swatch
    currentIndex = (currentIndex + 1) % swatches.length;
  }, 900);
}

// Smooth scrolling for navigation links
function initSmoothScrolling() {
  const navLinks = document.querySelectorAll('a[href^="#"]');
  
  navLinks.forEach(link => {
    link.addEventListener('click', function(e) {
      e.preventDefault();
      
      const targetId = this.getAttribute('href');
      const targetElement = document.querySelector(targetId);
      
      if (targetElement) {
        targetElement.scrollIntoView({
          behavior: 'smooth',
          block: 'start'
        });
      }
    });
  });
}

// Enhanced Contact form handling
function initContactForm() {
  const contactForm = document.getElementById('contact-form');
  const submitBtn = document.getElementById('submit-btn');
  const btnText = submitBtn?.querySelector('.btn-text');
  const btnLoading = submitBtn?.querySelector('.btn-loading');
  const formStatus = document.getElementById('form-status');

  function showStatus(message, type = 'info') {
    if (formStatus) {
      formStatus.innerHTML = `<div class="status-message status-${type}">${message}</div>`;
      formStatus.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      
      // Auto-hide success/info messages after 10 seconds
      if (type === 'success' || type === 'info') {
        setTimeout(() => {
          formStatus.innerHTML = '';
        }, 10000);
      }
    }
  }

  function setButtonState(loading = false) {
    if (submitBtn) {
      if (loading) {
        submitBtn.disabled = true;
        if (btnText) btnText.style.display = 'none';
        if (btnLoading) btnLoading.style.display = 'inline';
        submitBtn.classList.add('loading');
      } else {
        submitBtn.disabled = false;
        if (btnText) btnText.style.display = 'inline';
        if (btnLoading) btnLoading.style.display = 'none';
        submitBtn.classList.remove('loading');
      }
    }
  }
  
  if (contactForm) {
    contactForm.addEventListener('submit', async function(e) {
      e.preventDefault();
      
      // Clear previous status
      if (formStatus) formStatus.innerHTML = '';
      
      // Get form data
      const formData = new FormData(this);
      const name = formData.get('name')?.trim() || '';
      const email = formData.get('email')?.trim() || '';
      const message = formData.get('message')?.trim() || '';
      
      // Client-side validation
      if (!name || !email || !message) {
        showStatus('Please fill in all required fields.', 'error');
        return;
      }
      
      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        showStatus('Please enter a valid email address.', 'error');
        return;
      }
      
      // Validate message length
      if (message.length < 10) {
        showStatus('Please provide a more detailed message (at least 10 characters).', 'error');
        return;
      }
      
      setButtonState(true);
      showStatus('Sending your message...', 'info');
      
      try {
        // Submit to contact.php
        const response = await fetch(this.action, {
          method: 'POST',
          body: formData
        });
        
        const result = await response.json();
        
        if (response.ok && result.success) {
          showStatus('🎉 Thank you! Your message has been sent successfully. We\'ll get back to you within 24 hours.', 'success');
          this.reset();
        } else {
          const errorMessage = result.error || result.message || 'There was an error sending your message. Please try again or contact us directly.';
          showStatus(errorMessage, 'error');
        }
        
      } catch (error) {
        console.error('Form submission error:', error);
        showStatus('Network error. Please check your connection and try again, or contact us directly via email or phone.', 'error');
      } finally {
        setButtonState(false);
      }
    });

    // Form reset handler
    contactForm.addEventListener('reset', function() {
      if (formStatus) formStatus.innerHTML = '';
    });
  }
}

// Add scroll effect to header
function initScrollEffect() {
  const header = document.querySelector('.site-header');
  
  if (header) {
    window.addEventListener('scroll', () => {
      if (window.scrollY > 50) {
        header.style.background = 'linear-gradient(180deg, rgba(0,0,0,0.9), rgba(0,0,0,0.8))';
      } else {
        header.style.background = 'linear-gradient(180deg, rgba(0,0,0,0.25), rgba(0,0,0,0.06))';
      }
    });
  }
}

// Mobile menu functionality
function initMobileMenu() {
  const mobileMenuBtn = document.querySelector('.mobile-menu-btn');
  const mobileNav = document.querySelector('.mobile-nav');
  const mobileNavLinks = document.querySelectorAll('.mobile-nav a');
  
  if (mobileMenuBtn && mobileNav) {
    mobileMenuBtn.addEventListener('click', () => {
      mobileMenuBtn.classList.toggle('active');
      mobileNav.classList.toggle('active');
    });
    
    // Close mobile menu when clicking on a link
    mobileNavLinks.forEach(link => {
      link.addEventListener('click', () => {
        mobileMenuBtn.classList.remove('active');
        mobileNav.classList.remove('active');
      });
    });
    
    // Close mobile menu when clicking outside
    document.addEventListener('click', (e) => {
      if (!mobileMenuBtn.contains(e.target) && !mobileNav.contains(e.target)) {
        mobileMenuBtn.classList.remove('active');
        mobileNav.classList.remove('active');
      }
    });
  }
}

// Enhanced touch support for mobile devices
function initTouchSupport() {
  // Add touch feedback to buttons and cards
  const touchElements = document.querySelectorAll('.btn, .product-card, .nav a, .mobile-nav a');
  
  touchElements.forEach(element => {
    element.addEventListener('touchstart', function() {
      this.style.opacity = '0.8';
    });
    
    element.addEventListener('touchend', function() {
      this.style.opacity = '';
    });
    
    element.addEventListener('touchcancel', function() {
      this.style.opacity = '';
    });
  });
}

// Enhanced scroll animations for product cards
function initScrollAnimations() {
  const animateElements = document.querySelectorAll('.section-title, .lede, .home-text, .mockup, .product-card');
  
  const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
  };
  
  const scrollAnimationObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry, index) => {
      if (entry.isIntersecting) {
        // Add staggered delay for product cards in the same category
        const delay = entry.target.classList.contains('product-card') ? index * 100 : 0;
        
        setTimeout(() => {
          entry.target.style.opacity = '1';
          entry.target.style.transform = 'translateY(0)';
          entry.target.classList.add('animate-in');
        }, delay);
        
        scrollAnimationObserver.unobserve(entry.target);
      }
    });
  }, observerOptions);
  
  // Initialize elements for animation
  animateElements.forEach((element, index) => {
    element.style.opacity = '0';
    element.style.transform = 'translateY(30px)';
    element.style.transition = `opacity 0.6s ease, transform 0.6s ease`;
    scrollAnimationObserver.observe(element);
  });
}

// Price formatting utility
function formatPrice(price) {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  }).format(price).replace('PHP', '₱');
}

// Search functionality (basic)
function initProductSearch() {
  // This is a placeholder for search functionality
  // You can expand this to filter products based on search terms
  const searchInput = document.createElement('input');
  searchInput.type = 'text';
  searchInput.placeholder = 'Search products...';
  searchInput.style.cssText = `
    padding: 12px 16px;
    border-radius: 10px;
    border: 1px solid rgba(255,255,255,0.06);
    background: var(--glass);
    color: inherit;
    font-family: inherit;
    margin-bottom: 30px;
    width: 100%;
    max-width: 400px;
    display: block;
    margin-left: auto;
    margin-right: auto;
  `;
  
  // Add search to products section
  const productsSection = document.querySelector('.products .container');
  if (productsSection) {
    const lede = productsSection.querySelector('.lede');
    if (lede) {
      lede.parentNode.insertBefore(searchInput, lede.nextSibling);
    }
  }
  
  // Basic search functionality
  searchInput.addEventListener('input', function(e) {
    const searchTerm = e.target.value.toLowerCase();
    const productCards = document.querySelectorAll('.product-card');
    
    productCards.forEach(card => {
      const title = card.querySelector('.product-title')?.textContent.toLowerCase() || '';
      const description = card.querySelector('.product-description')?.textContent.toLowerCase() || '';
      
      if (title.includes(searchTerm) || description.includes(searchTerm) || searchTerm === '') {
        card.style.display = 'flex';
      } else {
        card.style.display = 'none';
      }
    });
  });
}

// Utility function for debouncing
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

// Enhanced window resize handler
const handleResize = debounce(() => {
  // Recalculate any position-dependent elements
  console.log('Window resized, recalculating layouts...');
}, 250);

// Initialize all functions when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
  // Initialize main page cart first
  mainCart = new MainPageCart();
  
  // Core functionality
  animateSwatches();
  initSmoothScrolling();
  initContactForm();
  initScrollEffect();
  initMobileMenu();
  initTouchSupport();
  initScrollAnimations();
  initCartButtons();
  initProductSearch();
  
  // Window events
  window.addEventListener('resize', handleResize);
  
  console.log('🚀 RBRM IT Solutions - E-commerce website loaded successfully!');
  console.log('🛒 Shopping cart functionality enabled with localStorage');
});

// Keyboard navigation for accessibility
document.addEventListener('keydown', function(e) {
  // Handle Enter key on product cards
  if (e.key === 'Enter') {
    const focusedElement = document.activeElement;
    if (focusedElement && focusedElement.classList.contains('btn') && focusedElement.classList.contains('cart')) {
      focusedElement.click();
    }
  }
  
  // Handle Escape key to close mobile menu
  if (e.key === 'Escape') {
    const mobileMenuBtn = document.querySelector('.mobile-menu-btn');
    const mobileNav = document.querySelector('.mobile-nav');
    if (mobileMenuBtn && mobileNav) {
      mobileMenuBtn.classList.remove('active');
      mobileNav.classList.remove('active');
    }
  }
});

// Export functions for potential external use
window.RBRMEcommerce = {
  mainCart,
  formatPrice,
  debounce
};