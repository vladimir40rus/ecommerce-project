// ============================================
// ORDERS.JS - Управление страницей "Мои заказы"
// ============================================

// Состояние пагинации
let ordersState = {
    items: [],
    total: 0,
    page: 1,
    page_size: 10
};

// ============================================
// ИНИЦИАЛИЗАЦИЯ
// ============================================

async function initOrders() {
    const user = getCurrentUser();
    const token = getToken();

    // Гость — приглашение войти
    if (!token || !user) {
        renderGuest();
        return;
    }

    // Продавец — у него нет заказов как покупателя
    if (user.role === 'seller') {
        renderSellerView();
        return;
    }

    // Показываем баннер, если пришли со страницы корзины (?success=1)
    showSuccessBannerIfNeeded();

    await loadOrders();
}

// ============================================
// ЗАГРУЗКА ЗАКАЗОВ
// ============================================

async function loadOrders() {
    const content = document.getElementById('ordersContent');
    const pagination = document.getElementById('paginationContainer');

    content.innerHTML = `
        <div class="orders-loading">
            <div class="orders-spinner"></div>
            <p class="orders-loading-text">Загрузка заказов...</p>
        </div>
    `;
    pagination.style.display = 'none';

    try {
        const token = getToken();
        const url = `${API_BASE_URL}/orders/?page=${ordersState.page}&page_size=${ordersState.page_size}`;

        const response = await fetch(url, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (response.status === 401) {
            const refreshed = await refreshAccessToken();
            if (refreshed) return loadOrders();
            clearTokens();
            window.location.href = 'login.html';
            return;
        }

        if (!response.ok) {
            throw new Error(`Ошибка ${response.status}`);
        }

        const data = await response.json();
        ordersState.items = data.items || [];
        ordersState.total = data.total || 0;
        ordersState.page = data.page || 1;
        ordersState.page_size = data.page_size || 10;

        renderOrders();
        updatePagination();
        updateCount();

    } catch (error) {
        console.error('❌ Ошибка загрузки заказов:', error);
        content.innerHTML = `
            <div class="orders-empty">
                <span class="orders-empty-icon">⚠️</span>
                <h2 class="orders-empty-title">Не удалось загрузить заказы</h2>
                <p class="orders-empty-text">${escapeHtml(error.message)}</p>
                <button class="orders-empty-btn" onclick="loadOrders()">🔄 Попробовать снова</button>
            </div>
        `;
    }
}

// ============================================
// ОТОБРАЖЕНИЕ ЗАКАЗОВ
// ============================================

function renderOrders() {
    const content = document.getElementById('ordersContent');
    const { items } = ordersState;

    if (!items || items.length === 0) {
        content.innerHTML = `
            <div class="orders-empty">
                <span class="orders-empty-icon">📦</span>
                <h2 class="orders-empty-title">У вас пока нет заказов</h2>
                <p class="orders-empty-text">Оформите первый заказ из корзины</p>
                <a href="index.html" class="orders-empty-btn">🏠 Перейти к покупкам</a>
            </div>
        `;
        return;
    }

    const html = items.map(order => renderOrderCard(order)).join('');
    content.innerHTML = `<div class="orders-list">${html}</div>`;
}

function renderOrderCard(order) {
    const items = order.items || [];
    const itemsCount = items.reduce((sum, i) => sum + i.quantity, 0);
    const statusInfo = getStatusInfo(order.status);
    const createdDate = formatDate(order.created_at);

    const itemsHtml = items.map(item => renderOrderItem(item)).join('');

    const canCancel = order.status === 'pending';

    return `
        <div class="order-card" data-order-id="${order.id}">
            <div class="order-header">
                <div class="order-info">
                    <span class="order-id">Заказ #${order.id}</span>
                    <span class="order-date">📅 ${createdDate}</span>
                    <span class="order-status ${statusInfo.class}">
                        ${statusInfo.icon} ${statusInfo.text}
                    </span>
                </div>
                <div class="order-total">
                    ${formatPrice(order.total_amount)} ₽
                </div>
            </div>

            <div class="order-items">
                ${itemsHtml}
            </div>

            <div class="order-footer">
                <div class="order-summary">
                    Товаров: <strong>${itemsCount}</strong>
                </div>
                <div class="order-actions">
                    <a href="order-details.html?id=${order.id}" class="btn-order btn-order-primary">
                        👁️ Подробнее
                    </a>
                    ${canCancel ? `
                        <button class="btn-order btn-order-danger"
                                onclick="cancelOrder(${order.id})">
                            ❌ Отменить
                        </button>
                    ` : ''}
                </div>
            </div>
        </div>
    `;
}

function renderOrderItem(item) {
    const product = item.product || {};
    const imageUrl = getProductImage(product);
    const name = product.name || `Товар #${item.product_id}`;

    return `
        <div class="order-item">
            <img class="order-item-image"
                 src="${imageUrl}"
                 alt="${escapeHtml(name)}"
                 onerror="this.src='image/no-image.png'">
            <div class="order-item-info">
                <a class="order-item-name" href="product.html?id=${item.product_id}">
                    ${escapeHtml(name)}
                </a>
                <div class="order-item-details">
                    ${item.quantity} × ${formatPrice(item.unit_price)} ₽
                </div>
            </div>
            <div class="order-item-total">
                ${formatPrice(item.total_price)} ₽
            </div>
        </div>
    `;
}

// ============================================
// СТАТУС ЗАКАЗА
// ============================================

function getStatusInfo(status) {
    const statuses = {
        'pending':   { text: 'Собирается',       icon: '⏳', class: 'status-pending' },
        'ready':     { text: 'Готов к выдаче',   icon: '📦', class: 'status-ready' },
        'delivered': { text: 'Выдан',            icon: '✅', class: 'status-delivered' },
        'cancelled': { text: 'Отменён',          icon: '❌', class: 'status-cancelled' },
    };
    return statuses[status] || { text: status, icon: '❓', class: 'status-pending' };
}

// ============================================
// ОТМЕНА ЗАКАЗА
// ============================================

async function cancelOrder(orderId) {
    if (!confirm(`Отменить заказ #${orderId}?`)) return;

    try {
        const token = getToken();
        const response = await fetch(`${API_BASE_URL}/orders/${orderId}/cancel`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (response.ok) {
            showToast('Заказ отменён', 'success');
            await loadOrders();
            await updateOrdersBadge();
        } else {
            const data = await response.json();
            throw new Error(data.detail || 'Ошибка отмены');
        }
    } catch (error) {
        console.error('❌ Ошибка отмены заказа:', error);
        showToast(error.message || 'Не удалось отменить заказ', 'error');
    }
}

// ============================================
// ПАГИНАЦИЯ
// ============================================

function updatePagination() {
    const pagination = document.getElementById('paginationContainer');
    const totalPages = Math.ceil(ordersState.total / ordersState.page_size) || 1;

    if (ordersState.total <= ordersState.page_size) {
        pagination.style.display = 'none';
        return;
    }

    pagination.style.display = 'flex';
    document.getElementById('prevBtn').disabled = ordersState.page <= 1;
    document.getElementById('nextBtn').disabled = ordersState.page >= totalPages;
    document.getElementById('pageInfo').textContent =
        `Страница ${ordersState.page} из ${totalPages}`;
    document.getElementById('totalInfo').textContent =
        `Всего заказов: ${ordersState.total}`;
}

function changePage(direction) {
    const totalPages = Math.ceil(ordersState.total / ordersState.page_size) || 1;

    if (direction === 'prev' && ordersState.page > 1) {
        ordersState.page--;
    } else if (direction === 'next' && ordersState.page < totalPages) {
        ordersState.page++;
    } else {
        return;
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
    loadOrders();
}

// ============================================
// СЧЁТЧИК
// ============================================

function updateCount() {
    const el = document.getElementById('ordersCount');
    const total = ordersState.total;

    if (total === 0) {
        el.textContent = 'Заказов нет';
        return;
    }

    el.textContent = `${total} ${pluralize(total, 'заказ', 'заказа', 'заказов')}`;
}

// ============================================
// ГОСТЬ / ПРОДАВЕЦ
// ============================================

function renderGuest() {
    document.getElementById('ordersContent').innerHTML = `
        <div class="orders-guest">
            <span class="orders-empty-icon">🔒</span>
            <h2 class="orders-empty-title">Войдите, чтобы увидеть заказы</h2>
            <p class="orders-empty-text">История заказов привязана к вашему аккаунту</p>
            <a href="login.html" class="orders-empty-btn">🔑 Войти</a>
        </div>
    `;
    document.getElementById('ordersCount').textContent = '—';
}

function renderSellerView() {
    document.getElementById('ordersContent').innerHTML = `
        <div class="orders-guest">
            <span class="orders-empty-icon">🛍️</span>
            <h2 class="orders-empty-title">Вы вошли как продавец</h2>
            <p class="orders-empty-text">История заказов доступна только покупателям</p>
            <a href="seller/dashboard.html" class="orders-empty-btn">📦 Кабинет продавца</a>
        </div>
    `;
    document.getElementById('ordersCount').textContent = '—';
}

// ============================================
// БАННЕР УСПЕШНОГО ОФОРМЛЕНИЯ
// ============================================

function showSuccessBannerIfNeeded() {
    const params = new URLSearchParams(window.location.search);
    if (params.get('success') !== '1') return;

    const orderId = params.get('order_id');
    const banner = document.createElement('div');
    banner.className = 'order-success-banner';
    banner.innerHTML = `
        <div class="icon">🎉</div>
        <div class="text">
            <h3>Заказ успешно оформлен!</h3>
            <p>${orderId ? `Номер заказа: #${orderId}. ` : ''}Мы свяжемся с вами для подтверждения.</p>
        </div>
    `;

    const container = document.querySelector('.orders-container');
    const header = document.querySelector('.orders-header');
    container.insertBefore(banner, header.nextSibling);

    // Убираем параметры из URL, чтобы при обновлении баннер не повторялся
    window.history.replaceState({}, '', 'orders.html');

    // Скрываем через 8 секунд
    setTimeout(() => {
        banner.style.transition = 'opacity 0.5s, transform 0.5s';
        banner.style.opacity = '0';
        banner.style.transform = 'translateY(-20px)';
        setTimeout(() => banner.remove(), 500);
    }, 8000);
}

// ============================================
// ВСПОМОГАТЕЛЬНЫЕ
// ============================================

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

function formatDate(isoString) {
    if (!isoString) return '—';
    try {
        const date = new Date(isoString);
        return date.toLocaleDateString('ru-RU', {
            day: '2-digit',
            month: 'long',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    } catch {
        return isoString;
    }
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

function showToast(message, type = 'info') {
    const colors = { success: '#34c759', error: '#ff3b30', info: '#007aff' };
    const toast = document.createElement('div');
    toast.textContent = message;
    Object.assign(toast.style, {
        position: 'fixed', bottom: '30px', right: '30px',
        padding: '14px 24px',
        background: colors[type] || colors.info,
        color: '#fff', borderRadius: '12px',
        fontSize: '15px', fontWeight: '600',
        boxShadow: '0 8px 25px rgba(0,0,0,0.2)',
        zIndex: '9999', opacity: '0',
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

// Экспорт
window.initOrders = initOrders;
window.loadOrders = loadOrders;
window.changePage = changePage;
window.cancelOrder = cancelOrder;