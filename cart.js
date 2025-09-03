// Cart functionality for cart.html page
class ShoppingCart {
    constructor() {
        this.cart = this.loadCart();
        this.shippingCost = 200; // Fixed shipping cost in PHP
        this.freeShippingThreshold = 50000; // Free shipping over ₱50,000
        this.init();
    }

    init() {
        this.renderCart();
        this.updateCartCount();
        this.setupEventListeners();
        
        // Set current year in footer
        const yearElement = document.getElementById('year');
        if (yearElement) {
            yearElement.textContent = new Date().getFullYear();
        }
    }

    // Load cart from localStorage
    loadCart() {
        try {
            const cartData = localStorage.getItem('rbrm_cart');
            return cartData ? JSON.parse(cartData) : [];
        } catch (error) {
            console.error('Error loading cart:', error);
            return [];
        }
    }

    // Save cart to localStorage
    saveCart() {
        try {
            localStorage.setItem('rbrm_cart', JSON.stringify(this.cart));
            this.dispatchCartUpdate();
        } catch (error) {
            console.error('Error saving cart:', error);
            this.showMessage('Error saving cart data', 'error');
        }
    }

    // Dispatch custom event for cart updates (for syncing with main page)
    dispatchCartUpdate() {
        const event = new CustomEvent('cartUpdated', {
            detail: { cart: this.cart, count: this.getTotalItems() }
        });
        window.dispatchEvent(event);
    }

    // Add item to cart
    addItem(product) {
        const existingItemIndex = this.cart.findIndex(item => item.name === product.name);
        
        if (existingItemIndex > -1) {
            this.cart[existingItemIndex].quantity += 1;
        } else {
            this.cart.push({
                ...product,
                quantity: 1,
                id: Date.now() + Math.random() // Unique ID
            });
        }
        
        this.saveCart();
        this.renderCart();
        this.showMessage(`${product.name} added to cart!`, 'success');
    }

    // Remove item from cart
    removeItem(itemId) {
        const itemIndex = this.cart.findIndex(item => item.id === itemId);
        if (itemIndex > -1) {
            const itemName = this.cart[itemIndex].name;
            this.cart.splice(itemIndex, 1);
            this.saveCart();
            this.renderCart();
            this.showMessage(`${itemName} removed from cart`, 'success');
        }
    }

    // Update item quantity
    updateQuantity(itemId, newQuantity) {
        const itemIndex = this.cart.findIndex(item => item.id === itemId);
        if (itemIndex > -1) {
            if (newQuantity <= 0) {
                this.removeItem(itemId);
            } else {
                this.cart[itemIndex].quantity = parseInt(newQuantity);
                this.saveCart();
                this.renderCart();
            }
        }
    }

    // Get total number of items
    getTotalItems() {
        return this.cart.reduce((total, item) => total + item.quantity, 0);
    }

    // Get cart subtotal
    getSubtotal() {
        return this.cart.reduce((total, item) => total + (item.price * item.quantity), 0);
    }

    // Get shipping cost
    getShipping() {
        const subtotal = this.getSubtotal();
        return subtotal >= this.freeShippingThreshold ? 0 : this.shippingCost;
    }

    // Get cart total
    getTotal() {
        return this.getSubtotal() + this.getShipping();
    }

    // Clear entire cart
    clearCart() {
        if (this.cart.length === 0) {
            this.showMessage('Cart is already empty', 'error');
            return;
        }
        
        if (confirm('Are you sure you want to clear your cart?')) {
            this.cart = [];
            this.saveCart();
            this.renderCart();
            this.showMessage('Cart cleared successfully', 'success');
        }
    }

    // Format currency
    formatCurrency(amount) {
        return `₱${amount.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }

    // Show status message
    showMessage(message, type = 'success') {
        const statusContainer = document.getElementById('cart-status');
        if (!statusContainer) return;
        
        const messageElement = document.createElement('div');
        messageElement.className = `cart-message ${type}`;
        messageElement.textContent = message;
        
        statusContainer.appendChild(messageElement);
        
        // Auto-remove after 5 seconds
        setTimeout(() => {
            if (messageElement.parentNode) {
                messageElement.remove();
            }
        }, 5000);
    }

    // Update cart count in header
    updateCartCount() {
        const cartCountElement = document.getElementById('cart-count');
        if (cartCountElement) {
            cartCountElement.textContent = this.getTotalItems();
        }
    }

    // Get product image or placeholder
    getProductImage(product) {
        if (product.image && product.image !== 'null' && !product.image.includes('placeholder')) {
            return `<img src="${product.image}" alt="${product.name}" class="cart-item-image" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
                    <div class="cart-item-placeholder" style="display: none;">${this.getProductIcon(product.name)}</div>`;
        } else {
            return `<div class="cart-item-placeholder">${this.getProductIcon(product.name)}</div>`;
        }
    }

    // Get product icon based on product name/category
    getProductIcon(productName) {
        const name = productName.toLowerCase();
        if (name.includes('ups') || name.includes('power')) return '🔋';
        if (name.includes('cctv') || name.includes('camera')) return '📹';
        if (name.includes('phone') || name.includes('smartphone')) return '📱';
        if (name.includes('computer') || name.includes('desktop') || name.includes('pc')) return '🖥️';
        return '📦'; // Default icon
    }

    // Render cart items
    renderCart() {
        const cartItemsContainer = document.getElementById('cart-items');
        const emptyCartContainer = document.getElementById('empty-cart');
        const cartSummaryContainer = document.getElementById('cart-summary');
        
        if (this.cart.length === 0) {
            // Show empty cart
            cartItemsContainer.style.display = 'none';
            cartSummaryContainer.style.display = 'none';
            emptyCartContainer.style.display = 'block';
        } else {
            // Show cart items
            emptyCartContainer.style.display = 'none';
            cartItemsContainer.style.display = 'block';
            cartSummaryContainer.style.display = 'block';
            
            // Render items
            cartItemsContainer.innerHTML = this.cart.map(item => `
                <div class="cart-item" data-item-id="${item.id}">
                    <div class="cart-item-image-container">
                        ${this.getProductImage(item)}
                    </div>
                    <div class="cart-item-details">
                        <h3 class="cart-item-name">${item.name}</h3>
                        <div class="cart-item-price">${this.formatCurrency(item.price)} each</div>
                    </div>
                    <div class="cart-item-controls">
                        <div class="quantity-controls">
                            <button class="quantity-btn" onclick="cart.updateQuantity('${item.id}', ${item.quantity - 1})" ${item.quantity <= 1 ? 'disabled' : ''}>−</button>
                            <input type="number" class="quantity-input" value="${item.quantity}" min="1" max="99" onchange="cart.updateQuantity('${item.id}', this.value)">
                            <button class="quantity-btn" onclick="cart.updateQuantity('${item.id}', ${item.quantity + 1})" ${item.quantity >= 99 ? 'disabled' : ''}>+</button>
                        </div>
                        <button class="remove-item" onclick="cart.removeItem('${item.id}')">Remove</button>
                        <div class="cart-item-total">${this.formatCurrency(item.price * item.quantity)}</div>
                    </div>
                </div>
            `).join('');
            
            // Update summary
            this.updateSummary();
        }
        
        this.updateCartCount();
    }

    // Update cart summary
    updateSummary() {
        const subtotal = this.getSubtotal();
        const shipping = this.getShipping();
        const total = this.getTotal();
        
        document.getElementById('cart-subtotal').textContent = this.formatCurrency(subtotal);
        document.getElementById('cart-shipping').textContent = shipping === 0 ? 'FREE' : this.formatCurrency(shipping);
        document.getElementById('cart-total').textContent = this.formatCurrency(total);
        
        // Show free shipping message
        if (subtotal >= this.freeShippingThreshold) {
            const shippingElement = document.getElementById('cart-shipping');
            shippingElement.style.color = 'var(--accent3)';
            shippingElement.style.fontWeight = '700';
        }
    }

    // Setup event listeners
    setupEventListeners() {
        // Listen for cart updates from other pages
        window.addEventListener('cartUpdated', (e) => {
            this.cart = e.detail.cart;
            this.renderCart();
        });

        // Mobile menu functionality
        const mobileMenuBtn = document.querySelector('.mobile-menu-btn');
        const mobileNav = document.querySelector('.mobile-nav');
        
        if (mobileMenuBtn && mobileNav) {
            mobileMenuBtn.addEventListener('click', () => {
                mobileMenuBtn.classList.toggle('active');
                mobileNav.classList.toggle('active');
            });
        }
        
        // Keyboard navigation
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                mobileMenuBtn?.classList.remove('active');
                mobileNav?.classList.remove('active');
            }
        });
    }

    // Proceed to checkout (placeholder function)
    proceedToCheckout() {
        if (this.cart.length === 0) {
            this.showMessage('Your cart is empty', 'error');
            return;
        }
        
        // Create checkout data
        const checkoutData = {
            items: this.cart,
            subtotal: this.getSubtotal(),
            shipping: this.getShipping(),
            total: this.getTotal(),
            timestamp: new Date().toISOString()
        };
        
        // For now, we'll just show an alert and log the data
        // In a real implementation, you would redirect to a payment processor
        console.log('Checkout Data:', checkoutData);
        
        alert(`Checkout Total: ${this.formatCurrency(this.getTotal())}\n\nIn a real implementation, this would redirect to payment processing.\n\nFor now, your order details have been logged to the console.`);
        
        // Optionally save order and clear cart
        // this.saveOrderToServer(checkoutData);
        // this.cart = [];
        // this.saveCart();
        // this.renderCart();
    }

    // Save order to server (placeholder - would need PHP backend)
    async saveOrderToServer(orderData) {
        try {
            const response = await fetch('save_order.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(orderData)
            });
            
            if (response.ok) {
                const result = await response.json();
                this.showMessage('Order saved successfully!', 'success');
                return result;
            } else {
                throw new Error('Failed to save order');
            }
        } catch (error) {
            console.error('Error saving order:', error);
            this.showMessage('Error saving order. Please try again.', 'error');
        }
    }
}

// Global functions for inline event handlers
window.clearCart = function() {
    cart.clearCart();
};

window.proceedToCheckout = function() {
    cart.proceedToCheckout();
};

// Initialize cart when DOM is loaded
let cart;
document.addEventListener('DOMContentLoaded', function() {
    cart = new ShoppingCart();
    console.log('🛒 Shopping cart initialized');
});

// Export for use in other files
window.ShoppingCart = ShoppingCart;