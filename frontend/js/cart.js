// ============================================
// CART.JS - Управление корзиной
// ============================================

// Глобальное состояние
let cartState = {
    items: [],
    total_quantity: 0,
    total_price: 0
};

// ============================================
// ЗАГРУЗКА КОРЗИНЫ С СЕРВЕРА
// ============================================

async function loadCart() {
    const container = document.getElementById('cartContent');
    const token = getToken();
    const user = getCurrentUser();

    // Гость — показать приглашение войти
    if (!token || !user) {
        container.innerHTML = renderGuestView();
        return;
    }

    // Продавец не может иметь корзину
    if (user.role === 'seller') {
        container.innerHTML = renderSellerView();
        return;
    }

    container.innerHTML = `
        <div class="cart-loading">
            <div class="cart-spinner"></div>
            <p class="cart-loading-text">Загрузка корзины...</p>
        </div>
    `;

    try {
        const response = await fetch(`${API_BASE_URL}/cart`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (response.status === 401) {
            // Токен просрочен — попробуем обновить
            const refreshed = await refreshAccessToken();
            if (refreshed) {
                return loadCart();
            }
            clearTokens();
            window.location.href = 'login.html';
            return;
        }

        if (!response.ok) {
            throw new Error(`Ошибка ${response.status}`);
        }

        const data = await response.json();
        cartState = {
            items: data.items || [],
            total_quantity: data.total_quantity || 0,
            total_price: parseFloat(data.total_price) || 0
        };

        renderCart();
        updateCartBadge();

    } catch (error) {
        console.error('❌ Ошибка загрузки корзины:', error);
        container.innerHTML = `
            <div class="cart-empty">
                <span class="cart-empty-icon">⚠️</span>
                <h2 class="cart-empty-title">Не удалось загрузить корзину</h2>
                <p class="cart-empty-text">${error.message}</p>
                <button class="cart-empty-btn" onclick="loadCart()">🔄 Попробовать снова</button>
            </div>
        `;
    }
}

// ============================================
// ОТОБРАЖЕНИЕ КОРЗИНЫ
// ============================================

function renderCart() {
    const container = document.getElementById('cartContent');
    const { items, total_quantity, total_price } = cartState;

    // Обновляем бейдж в заголовке
    document.getElementById('cartCountBadge').textContent =
        total_quantity > 0
            ? `${total_quantity} ${pluralize(total_quantity, 'товар', 'товара', 'товаров')}`
            : 'Пусто';

    // Пустая корзина
    if (!items || items.length === 0) {
        container.innerHTML = `
            <div class="cart-empty">
                <span class="cart-empty-icon">🛒</span>
                <h2 class="cart-empty-title">Корзина пуста</h2>
                <p class="cart-empty-text">Добавьте товары, чтобы оформить заказ</p>
                <a href="index.html" class="cart-empty-btn">🏠 Перейти к покупкам</a>
            </div>
        `;
        return;
    }

    // Список товаров + панель итогов
    const itemsHtml = items.map(item => renderCartItem(item)).join('');

    container.innerHTML = `
        <div class="cart-layout">
            <div class="cart-items">
                ${itemsHtml}
            </div>
            <aside class="cart-summary">
                <h2 class="cart-summary-title">Итого</h2>
                <div class="summary-row">
                    <span>Товаров:</span>
                    <span>${total_quantity} шт.</span>
                </div>
                <div class="summary-row">
                    <span>Сумма:</span>
                    <span>${formatPrice(total_price)} ₽</span>
                </div>
                <div class="summary-row">
                    <span>Доставка:</span>
                    <span>${total_price >= 5000 ? 'Бесплатно 🎉' : '500 ₽'}</span>
                </div>
                <div class="summary-row total">
                    <span>К оплате:</span>
                    <span class="value">${formatPrice(total_price + (total_price >= 5000 ? 0 : 500))} ₽</span>
                </div>

                <button class="checkout-btn" id="checkoutBtn" onclick="checkout()">
                    ✅ Оформить заказ
                </button>
                <button class="clear-cart-btn" onclick="clearCart()">
                    🗑️ Очистить корзину
                </button>
            </aside>
        </div>
    `;
}

function renderCartItem(item) {
    const product = item.product || {};
    const imageUrl = getProductImage(product);
    const itemTotal = parseFloat(product.price) * item.quantity;

    return `
        <div class="cart-item" data-item-id="${item.id}" data-product-id="${product.id}">
            <img class="cart-item-image"
                 src="${imageUrl}"
                 alt="${escapeHtml(product.name || 'Товар')}"
                 onerror="this.src='image/no-image.png'">

            <div class="cart-item-info">
                <a class="cart-item-name" href="product.html?id=${product.id}">
                    ${escapeHtml(product.name || 'Без названия')}
                </a>
                <div class="cart-item-price">
                    Цена: <strong>${formatPrice(product.price)} ₽</strong>
                </div>
                ${product.stock !== undefined ? `
                    <div style="font-size:12px; color:${product.stock > 0 ? '#34c759' : '#ff3b30'};">
                        ${product.stock > 0 ? `✅ В наличии (${product.stock} шт.)` : '❌ Нет в наличии'}
                    </div>
                ` : ''}
            </div>

            <div class="cart-item-actions">
                <div class="quantity-control">
                    <button class="quantity-btn"
                            onclick="changeQuantity(${item.id}, ${item.quantity - 1})"
                            ${item.quantity <= 1 ? 'disabled' : ''}>−</button>
                    <span class="quantity-value">${item.quantity}</span>
                    <button class="quantity-btn"
                            onclick="changeQuantity(${item.id}, ${item.quantity + 1})"
                            ${product.stock !== undefined && item.quantity >= product.stock ? 'disabled' : ''}>+</button>
                </div>
                <div class="cart-item-total">${formatPrice(itemTotal)} ₽</div>
                <button class="btn-remove" onclick="removeItem(${item.id})">
                    🗑️ Удалить
                </button>
            </div>
        </div>
    `;
}

function renderGuestView() {
    return `
        <div class="cart-guest">
            <span class="cart-empty-icon">🔒</span>
            <h2 class="cart-empty-title">Войдите, чтобы увидеть корзину</h2>
            <p class="cart-empty-text">Корзина привязана к вашему аккаунту и доступна с любого устройства</p>
            <a href="login.html" class="cart-empty-btn">🔑 Войти</a>
            <a href="register.html" class="cart-empty-btn"
               style="background:#f39c12; margin-left:10px;">📝 Регистрация</a>
        </div>
    `;
}

function renderSellerView() {
    return `
        <div class="cart-guest">
            <span class="cart-empty-icon">🛍️</span>
            <h2 class="cart-empty-title">Вы вошли как продавец</h2>
            <p class="cart-empty-text">Корзина доступна только покупателям</p>
            <a href="seller/dashboard.html" class="cart-empty-btn">📦 Перейти в кабинет продавца</a>
        </div>
    `;
}

// ============================================
// ИЗМЕНЕНИЕ КОЛИЧЕСТВА
// ============================================

async function changeQuantity(itemId, newQuantity) {
    if (newQuantity < 1) return;

    const item = cartState.items.find(i => i.id === itemId);
    if (!item) return;

    // Оптимистичное обновление UI
    const oldQuantity = item.quantity;
    const oldTotal = cartState.total_price;

    item.quantity = newQuantity;
    recalcTotals();
    renderCart();
    updateCartBadge();

    try {
        const token = getToken();
        const response = await fetch(`${API_BASE_URL}/cart/items/${itemId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ quantity: newQuantity })
        });

        if (!response.ok) {
            throw new Error(`Ошибка ${response.status}`);
        }

        // Синхронизируем с сервером (получаем актуальные данные)
        const data = await response.json();
        // Если сервер возвращает обновлённую корзину — используем её
        if (data.items) {
            cartState = {
                items: data.items,
                total_quantity: data.total_quantity,
                total_price: parseFloat(data.total_price)
            };
            renderCart();
            updateCartBadge();
        }

    } catch (error) {
        console.error('❌ Ошибка изменения количества:', error);
        // Откат
        item.quantity = oldQuantity;
        cartState.total_price = oldTotal;
        renderCart();
        updateCartBadge();
        showToast('Не удалось изменить количество', 'error');
    }
}

// ============================================
// УДАЛЕНИЕ ПОЗИЦИИ
// ============================================

async function removeItem(itemId) {
    if (!confirm('Удалить товар из корзины?')) return;

    try {
        const token = getToken();
        const response = await fetch(`${API_BASE_URL}/cart/items/${itemId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (response.status === 204 || response.ok) {
            showToast('Товар удалён из корзины', 'success');
            await loadCart();
        } else {
            throw new Error(`Ошибка ${response.status}`);
        }
    } catch (error) {
        console.error('❌ Ошибка удаления:', error);
        showToast('Не удалось удалить товар', 'error');
    }
}

// ============================================
// ОЧИСТКА КОРЗИНЫ
// ============================================

async function clearCart() {
    if (!confirm('Очистить всю корзину?')) return;

    try {
        const token = getToken();
        const response = await fetch(`${API_BASE_URL}/cart`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (response.status === 204 || response.ok) {
            showToast('Корзина очищена', 'success');
            await loadCart();
        } else {
            throw new Error(`Ошибка ${response.status}`);
        }
    } catch (error) {
        console.error('❌ Ошибка очистки:', error);
        showToast('Не удалось очистить корзину', 'error');
    }
}

// ============================================
// ОФОРМЛЕНИЕ ЗАКАЗА
// ============================================

async function checkout() {
    const btn = document.getElementById('checkoutBtn');
    if (!btn) return;

    if (!cartState.items || cartState.items.length === 0) {
        showToast('Корзина пуста', 'error');
        return;
    }

    btn.disabled = true;
    btn.innerHTML = '⏳ Оформление...';

    try {
        const token = getToken();
        const response = await fetch(`${API_BASE_URL}/cart/checkout`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (response.ok) {
            showToast('🎉 Заказ успешно оформлен!', 'success');
            // Можно редиректить на страницу заказов
            setTimeout(() => {
                window.location.href = `orders.html?success=1&order_id=${data.id || ''}`;
            }, 1500);
        } else {
            throw new Error(data.detail || 'Ошибка оформления');
        }
    } catch (error) {
        console.error('❌ Ошибка оформления заказа:', error);
        showToast(error.message || 'Не удалось оформить заказ', 'error');
        btn.disabled = false;
        btn.innerHTML = '✅ Оформить заказ';
    }
}

// ============================================
// ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ
// ============================================

function recalcTotals() {
    cartState.total_quantity = cartState.items.reduce((sum, i) => sum + i.quantity, 0);
    cartState.total_price = cartState.items.reduce(
        (sum, i) => sum + parseFloat(i.product.price) * i.quantity,
        0
    );
}

function getProductImage(product) {
    if (!product.image_url || product.image_url === 'string' || product.image_url === 'null') {
        return 'image/no-image.png';
    }
    if (product.image_url.startsWith('http')) return product.image_url;
    if (product.image_url.startsWith('/media/')) return `${API_BASE_URL}${product.image_url}`;
    if (product.image_url.startsWith('media/')) return `${API_BASE_URL}/${product.image_url}`;
    return `${API_BASE_URL}/media/products/${product.image_url}`;
}

function formatPrice(value) {
    return Number(value).toLocaleString('ru-RU', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
    });
}

function pluralize(n, one, few, many) {
    const mod10 = n % 10;
    const mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return one;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return few;
    return many;
}

function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

// ============================================
// БЕЙДЖ В ШАПКЕ
// ============================================

function updateCartBadge() {
    const badge = document.getElementById('cartBadge');
    if (!badge) return;

    if (cartState.total_quantity > 0) {
        badge.textContent = cartState.total_quantity;
        badge.style.display = 'inline-block';
    } else {
        badge.style.display = 'none';
    }
}

// ============================================
// TOAST-УВЕДОМЛЕНИЯ
// ============================================

function showToast(message, type = 'info') {
    const colors = {
        success: '#34c759',
        error: '#ff3b30',
        info: '#007aff'
    };

    const toast = document.createElement('div');
    toast.textContent = message;
    Object.assign(toast.style, {
        position: 'fixed',
        bottom: '30px',
        right: '30px',
        padding: '14px 24px',
        background: colors[type] || colors.info,
        color: '#fff',
        borderRadius: '12px',
        fontSize: '15px',
        fontWeight: '600',
        boxShadow: '0 8px 25px rgba(0,0,0,0.2)',
        zIndex: '9999',
        opacity: '0',
        transform: 'translateY(20px)',
        transition: 'all 0.3s ease'
    });

    document.body.appendChild(toast);

    requestAnimationFrame(() => {
        toast.style.opacity = '1';
        toast.style.transform = 'translateY(0)';
    });

    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(20px)';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// ============================================
// ИНИЦИАЛИЗАЦИЯ
// ============================================

async function initCart() {
    await loadCart();
}

window.initCart = initCart;
window.loadCart = loadCart;
window.changeQuantity = changeQuantity;
window.removeItem = removeItem;
window.clearCart = clearCart;
window.checkout = checkout;
window.showToast = showToast;

console.log('🛒 cart.js загружен');