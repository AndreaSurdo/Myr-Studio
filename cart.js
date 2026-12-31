(function () {
    'use strict';

    function parsePrice(priceStr) {
        if (typeof priceStr === 'number') {
            return Number.isFinite(priceStr) ? priceStr : 0;
        }
        if (typeof priceStr !== 'string') return 0;
        const cleaned = priceStr.replace(/[^0-9.,-]/g, '').replace(/,/g, '');
        const num = parseFloat(cleaned);
        return Number.isFinite(num) ? num : 0;
    }

    function readCart() {
        if (typeof window.getCartItems === 'function') {
            return window.getCartItems();
        }
        try {
            const parsed = JSON.parse(window.localStorage.getItem('myr_cart_items') || '[]');
            return Array.isArray(parsed) ? parsed : [];
        } catch (e) {
            return [];
        }
    }

    function writeCart(items) {
        if (typeof window.saveCartItems === 'function') {
            window.saveCartItems(items);
            return;
        }
        try {
            window.localStorage.setItem('myr_cart_items', JSON.stringify(items));
            window.localStorage.setItem('myr_cart_count', String(items.length));
        } catch (e) {
            // Ignore storage errors
        }
    }

    function normalizeImg(src) {
        if (typeof window.normalizeProductImage === 'function') {
            return window.normalizeProductImage(src);
        }
        if (typeof src !== 'string') return '';
        return src.replace(/^(assets\/(?:bag-\d+|hero|sustainability-hero))\.png$/i, '$1.webp');
    }

    function removeFromCart(index) {
        const items = readCart();
        if (index < 0 || index >= items.length) return;
        items.splice(index, 1);
        writeCart(items);
        if (typeof window.updateCartCount === 'function') {
            window.updateCartCount();
        }
        renderCart();
    }

    function renderCart() {
        const cartContent = document.getElementById('cart-content');
        const statusEl = document.getElementById('cart-checkout-status');
        if (!cartContent) return;

        if (statusEl) {
            statusEl.hidden = true;
            statusEl.textContent = '';
        }

        const cartItems = readCart();
        cartContent.textContent = '';

        if (cartItems.length === 0) {
            const empty = document.createElement('p');
            empty.className = 'cart-empty';
            empty.textContent = 'Your cart is empty.';
            cartContent.appendChild(empty);
            return;
        }

        const list = document.createElement('div');
        list.className = 'cart-items';
        let total = 0;

        cartItems.forEach((item, index) => {
            if (!item || typeof item !== 'object') return;
            const title = typeof item.title === 'string' ? item.title : 'Product';
            const price = typeof item.price === 'string' ? item.price : '€ 0.00';
            const imgSrc = normalizeImg(item.image);
            total += parsePrice(price);

            const row = document.createElement('div');
            row.className = 'cart-item';

            const img = document.createElement('img');
            img.src = imgSrc;
            img.alt = title;
            img.width = 120;
            img.height = 150;
            img.decoding = 'async';
            img.className = 'cart-item-img';

            const details = document.createElement('div');
            details.className = 'cart-item-details';

            const nameEl = document.createElement('div');
            nameEl.className = 'cart-item-name';
            nameEl.textContent = title;

            const priceEl = document.createElement('div');
            priceEl.className = 'cart-item-price';
            priceEl.textContent = price;

            details.appendChild(nameEl);
            details.appendChild(priceEl);

            const removeBtn = document.createElement('button');
            removeBtn.type = 'button';
            removeBtn.className = 'cart-item-remove';
            removeBtn.textContent = 'Remove';
            removeBtn.setAttribute('aria-label', `Remove ${title} from cart`);
            removeBtn.addEventListener('click', () => removeFromCart(index));

            row.appendChild(img);
            row.appendChild(details);
            row.appendChild(removeBtn);
            list.appendChild(row);
        });

        const summary = document.createElement('div');
        summary.className = 'cart-summary';

        const totalEl = document.createElement('div');
        totalEl.className = 'cart-total';
        totalEl.textContent = `Total: € ${total.toLocaleString('de-DE', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        })}`;

        const checkoutBtn = document.createElement('button');
        checkoutBtn.type = 'button';
        checkoutBtn.className = 'checkout-btn';
        checkoutBtn.textContent = 'Checkout';
        checkoutBtn.addEventListener('click', () => {
            if (statusEl) {
                statusEl.textContent =
                    'Online checkout is coming soon. Please contact hello@myr-studio.com to complete your order.';
                statusEl.hidden = false;
            }
        });

        summary.appendChild(totalEl);
        summary.appendChild(checkoutBtn);

        cartContent.appendChild(list);
        cartContent.appendChild(summary);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', renderCart);
    } else {
        renderCart();
    }

    window.addEventListener('storage', (e) => {
        if (e.key === 'myr_cart_items' || e.key === 'myr_cart_count') {
            renderCart();
        }
    });
})();
