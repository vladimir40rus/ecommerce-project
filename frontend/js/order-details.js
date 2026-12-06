// ============================================
// ORDER-DETAILS.JS - Детали одного заказа
// ============================================

let currentOrder = null;

// ============================================
// ПУНКТ ВЫДАЧИ
// ============================================

const PICKUP_POINT = {
    address: 'ул. Маркса, 45, г. Обнинск',
    hours:   'Пн–Сб: 10:00–20:00',
    phone:   '+7 (999) 123-45-67',
};

// ============================================
// ИНИЦИАЛИЗАЦИЯ
// ============================================

async function initOrderDetails() {
    const content = document.getElementById('orderDetailsContent');
    const user = getCurrentUser();
    const token = getToken();

    // 1. Проверяем авторизацию
    if (!token || !user) {
        content.innerHTML = renderError(
            '🔒',
            'Войдите, чтобы увидеть заказ',
            'Детали заказа доступны только владельцу',
            { text: '🔑 Войти', href: 'login.html', primary: true }
        );
        return;
    }

    // 2. Получаем ID заказа из URL
    const params = new URLSearchParams(window.location.search);
    const orderId = params.get('id');

    if (!orderId || isNaN(Number(orderId))) {
        content.innerHTML = renderError(
            '❓',
            'Заказ не указан',
            'В адресе нет параметра ?id=...',
            { text: '← К заказам', href: 'orders.html', primary: true }
        );
        return;
    }

    document.getElementById('breadcrumbOrder').textContent = `Заказ #${orderId}`;

    // 3. Загружаем заказ
    await loadOrder(orderId);
}

// ============================================
// ЗАГРУЗКА ЗАКАЗА
// ============================================

async function loadOrder(orderId) {
    const content = document.getElementById('orderDetailsContent');

    content.innerHTML = `
        <div class="order-details-loading">
            <div class="order-details-spinner"></div>
            <p class="order-details-loading-text">Загрузка заказа #${orderId}...</p>
        </div>
    `;

    try {
        const token = getToken();
        const response = await fetch(`${API_BASE_URL}/orders/${orderId}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        // 401 — токен просрочен, пробуем обновить
        if (response.status === 401) {
            const refreshed = await refreshAccessToken();
            if (refreshed) return loadOrder(orderId);
            clearTokens();
            window.location.href = 'login.html';
            return;
        }

        // 404 — заказа нет или он чужой
        if (response.status === 404) {
            content.innerHTML = renderError(
                '🔍',
                'Заказ не найден',
                'Возможно, он был удалён или принадлежит другому пользователю',
                { text: '← К заказам', href: 'orders.html', primary: true }
            );
            return;
        }

        if (!response.ok) {
            throw new Error(`Ошибка ${response.status}`);
        }

        const order = await response.json();
        currentOrder = order;
        renderOrder(order);

    } catch (error) {
        console.error('❌ Ошибка загрузки заказа:', error);
        content.innerHTML = renderError(
            '⚠️',
            'Не удалось загрузить заказ',
            error.message,
            { text: '🔄 Попробовать снова', onclick: `loadOrder(${orderId})`, primary: true }
        );
    }
}

// ============================================
// ОТОБРАЖЕНИЕ
// ============================================

function renderOrder(order) {
    const content = document.getElementById('orderDetailsContent');

    const items = order.items || [];
    const statusInfo = getStatusInfo(order.status);
    const createdDate = formatDate(order.created_at);

    const canCancel = order.status === 'pending';
    const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);

    // Дополнительная строка статуса в шапке
    const statusHtml = `
        <span class="order-status-badge ${statusInfo.class}">
            ${statusInfo.icon} ${statusInfo.text}
        </span>
    `;

    // Товары
    const itemsHtml = items.length > 0
        ? items.map(item => renderOrderItem(item)).join('')
        : `<p style="text-align:center;color:#999;padding:20px 0;">Товары отсутствуют</p>`;

    content.innerHTML = `
        <!-- Карточка заказа -->
        <div class="order-detail-card">
            <div class="order-detail-header">
                <div>
                    <h1>Заказ #${order.id}</h1>
                    <div class="order-detail-meta">
                        <span class="order-detail-meta-item">
                            📅 ${createdDate}
                        </span>
                        ${order.updated_at && order.updated_at !== order.created_at ? `
                            <span class="order-detail-meta-item">
                                🔄 Обновлён: ${formatDate(order.updated_at)}
                            </span>
                        ` : ''}
                        <span class="order-detail-meta-item">
                            📦 Товаров: ${totalItems} шт.
                        </span>
                    </div>
                </div>
                <div>${statusHtml}</div>
            </div>

                                    <h2 class="order-detail-items-title">Состав заказа</h2>
            <div class="order-detail-items">
                ${itemsHtml}
            </div>
        </div>

        ${order.status === 'ready' ? `
            <div class="pickup-info">
                <h3>📍 Пункт выдачи</h3>
                <p><strong>Адрес:</strong> ${PICKUP_POINT.address}</p>
                <p><strong>Часы работы:</strong> ${PICKUP_POINT.hours}</p>
                <p><strong>Телефон:</strong> ${PICKUP_POINT.phone}</p>
                <p class="hint">💵 Оплата производится при получении наличными или картой.</p>
            </div>
        ` : ''}

        <!-- Итоговая панель -->
        <div class="order-detail-summary">
            <h2>Итого</h2>
            <div class="summary-row">
                <span>Товаров:</span>
                <span>${totalItems} шт.</span>
            </div>
            <div class="summary-row">
                <span>Сумма заказа:</span>
                <span>${formatPrice(order.total_amount)} ₽</span>
            </div>
            <div class="summary-row">
                <span>Доставка:</span>
                <span>${Number(order.total_amount) >= 5000 ? 'Самовывоз' : '500 ₽'}</span>
            </div>
            <div class="summary-row total">
                <span>К оплате:</span>
                <span class="value">
                    ${formatPrice(Number(order.total_amount) + (Number(order.total_amount) >= 5000 ? 0 : 500))} ₽
                </span>
            </div>
        </div>

        <!-- Кнопки -->
        <div class="order-detail-actions">
            <a href="orders.html" class="btn-detail btn-detail-secondary">
                ← Все заказы
            </a>
            ${canCancel ? `
                <button class="btn-detail btn-detail-danger" id="cancelBtn" onclick="handleCancel(${order.id})">
                    ❌ Отменить заказ
                </button>
            ` : ''}
        </div>
    `;
}

function renderOrderItem(item) {
    const product = item.product || {};
    const imageUrl = getProductImage(product);
    const name = product.name || `Товар #${item.product_id}`;

    return `
        <div class="order-detail-item">
            <img class="order-detail-item-image"
                 src="${imageUrl}"
                 alt="${escapeHtml(name)}"
                 onerror="this.src='image/no-image.png'">

            <div class="order-detail-item-info">
               <a class="order-detail-item-name" href="product.html?id=${item.product_id}">
                    ${escapeHtml(name)}
                </a>
                <div class="order-detail-item-meta">
                    ${formatPrice(item.unit_price)} ₽ × ${item.quantity} шт.
                </div>
            </div>

            <div class="order-detail-item-total">
                ${formatPrice(item.total_price)} ₽
                <span class="qty">${item.quantity} шт.</span>
            </div>
        </div>
    `;
}

// ============================================
// ОТМЕНА ЗАКАЗА
// ============================================

async function handleCancel(orderId) {
    if (!confirm(`Отменить заказ #${orderId}? Товары вернутся на склад.`)) return;

    const btn = document.getElementById('cancelBtn');
    if (btn) {
        btn.disabled = true;
        btn.innerHTML = '⏳ Отмена...';
    }

    try {
        const token = getToken();
        const response = await fetch(`${API_BASE_URL}/orders/${orderId}/cancel`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (response.ok) {
            showToast('Заказ отменён', 'success');
            await updateOrdersBadge();
            // Перезагружаем страницу с данными
            setTimeout(() => loadOrder(orderId), 800);
        } else {
            const data = await response.json().catch(() => ({}));
            throw new Error(data.detail || 'Ошибка отмены');
        }
    } catch (error) {
        console.error('❌ Ошибка отмены:', error);
        showToast(error.message || 'Не удалось отменить заказ', 'error');
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = '❌ Отменить заказ';
        }
    }
}

// ============================================
// СОСТОЯНИЕ ОШИБКИ
// ============================================

function renderError(icon, title, text, action) {
    let actionHtml = '';
    if (action) {
        if (action.href) {
            actionHtml = `<a href="${action.href}" class="btn-detail ${action.primary ? 'btn-detail-primary' : 'btn-detail-secondary'}">${action.text}</a>`;
        } else if (action.onclick) {
            actionHtml = `<button class="btn-detail ${action.primary ? 'btn-detail-primary' : 'btn-detail-secondary'}" onclick="${action.onclick}">${action.text}</button>`;
        }
    }

    return `
        <div class="order-details-error">
            <span class="order-details-error-icon">${icon}</span>
            <h2 class="order-details-error-title">${escapeHtml(title)}</h2>
            <p class="order-details-error-text">${escapeHtml(text)}</p>
            <div style="display:flex; gap:10px; justify-content:center; flex-wrap:wrap;">
                ${actionHtml}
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
window.initOrderDetails = initOrderDetails;
window.loadOrder = loadOrder;
window.handleCancel = handleCancel;