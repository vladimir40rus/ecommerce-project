// ============================================
// AUTH.JS - Управление авторизацией (v2)
// ============================================

const API_BASE_URL = 'https://backend-production-ded9535a.up.railway.app';

// ============================================
// ПОЛУЧЕНИЕ ДАННЫХ ПОЛЬЗОВАТЕЛЯ
// ============================================

function getCurrentUser() {
    try {
        const userData = localStorage.getItem('user') || sessionStorage.getItem('user');
        if (userData) return JSON.parse(userData);
    } catch (e) {
        console.error('Ошибка парсинга user data:', e);
    }
    return null;
}

function getUserRole() {
    const user = getCurrentUser();
    return user ? (user.role || 'guest') : 'guest';
}

function getUserEmail() {
    const user = getCurrentUser();
    return user ? (user.email || user.username || 'Пользователь') : 'Гость';
}

function getUserId() {
    const user = getCurrentUser();
    return user ? user.id : null;
}

function getToken() {
    return localStorage.getItem('access_token') || sessionStorage.getItem('access_token');
}

function getRefreshToken() {
    return localStorage.getItem('refresh_token') || sessionStorage.getItem('refresh_token');
}

function isAuthenticated() {
    return !!getToken();
}

// ============================================
// ОТОБРАЖЕНИЕ РОЛИ
// ============================================

function getRoleDisplay(role) {
    const roles = {
        'admin': 'Админ',
        'seller': 'Продавец',
        'buyer': 'Покупатель',
        'guest': 'Гость'
    };
    return roles[role] || role || 'Гость';
}

function getRoleIcon(role) {
    const icons = {
        'admin': '👑',
        'seller': '🛍️',
        'buyer': '🛒',
        'guest': '👤'
    };
    return icons[role] || '👤';
}

function getRoleColor(role) {
    const colors = {
        'admin': '#8e44ad',
        'seller': '#3498db',
        'buyer': '#2ecc71',
        'guest': '#95a5a6'
    };
    return colors[role] || '#95a5a6';
}

// ============================================
// ОБНОВЛЕНИЕ СЕКЦИИ АВТОРИЗАЦИИ
// ============================================

function updateAuthSection(element) {
    if (!element) return;

    const token = getToken();
    const user = getCurrentUser();
    const role = getUserRole();
    const email = getUserEmail();

    if (token && user) {
        const roleDisplay = getRoleDisplay(role);
        const roleIcon = getRoleIcon(role);
        const roleColor = getRoleColor(role);

        element.innerHTML = `
            <div style="display: flex; align-items: center; gap: 8px;">
                <div style="display: flex; align-items: center; gap: 6px; background: #f0f2f5; padding: 3px 10px 3px 8px; border-radius: 16px; border: 2px solid ${roleColor};">
                    <span style="font-size: 14px;">${roleIcon}</span>
                    <span style="color: #333; font-size: 11px; font-weight: 500; max-width: 90px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                        ${email}
                    </span>
                    <span style="background: ${roleColor}; color: white; font-size: 9px; padding: 1px 7px; border-radius: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.3px;">
                        ${roleDisplay}
                    </span>
                </div>
                <a class="header__button" href="#" onclick="logout(); return false;"
                   style="background: #ff6b6b; padding: 5px 14px; font-size: 11px; min-width: auto; border-radius: 16px;">
                    ВЫЙТИ
                </a>
            </div>
        `;
    } else {
        element.innerHTML = `
            <div style="display: flex; align-items: center; gap: 8px;">
                <div style="display: flex; align-items: center; gap: 6px; background: #f0f2f5; padding: 3px 12px; border-radius: 16px; border: 2px solid #95a5a6;">
                    <span style="font-size: 13px;">👤</span>
                    <span style="color: #999; font-size: 11px; font-weight: 500;">Гость</span>
                </div>
                <a class="header__button" href="login.html"
                   style="padding: 5px 14px; font-size: 11px; min-width: auto; border-radius: 16px;">
                    ВОЙТИ
                </a>
            </div>
        `;
    }
}

// ============================================
// ВЫХОД
// ============================================

function goToLogin() {
    const path = window.location.pathname;
    const isSubfolder = path.includes('/seller/') || path.includes('/admin/');
    window.location.href = isSubfolder ? '../login.html' : 'login.html';
}

function logout() {
    clearTokens();
    
    // Определяем, в какой папке мы находимся
    const path = window.location.pathname;
    const isSubfolder = path.includes('/seller/') || path.includes('/admin/');
    const loginPath = isSubfolder ? '../login.html' : 'login.html';
    
    window.location.href = loginPath;
}

// ============================================
// ПРОВЕРКА ТОКЕНА
// ============================================

async function checkTokenValidity() {
    const token = getToken();
    if (!token) return false;

    try {
        const payload = parseJwt(token);
        if (!payload) return false;

        if (payload.exp && payload.exp < Date.now() / 1000) {
            const refreshed = await refreshAccessToken();
            if (!refreshed) {
                clearTokens();
                return false;
            }
            return true;
        }

        const userData = {
            email: payload.sub,
            role: payload.role,
            id: payload.id
        };

        const storage = localStorage.getItem('access_token') ? localStorage : sessionStorage;
        storage.setItem('user', JSON.stringify(userData));
        if (userData.role) storage.setItem('user_role', userData.role);

        return true;
    } catch (error) {
        console.error('Ошибка проверки токена:', error);
        return false;
    }
}

// ============================================
// JWT
// ============================================

function parseJwt(token) {
    try {
        const base64Url = token.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const jsonPayload = decodeURIComponent(
            atob(base64)
                .split('')
                .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
                .join('')
        );
        return JSON.parse(jsonPayload);
    } catch (e) {
        console.error('Ошибка парсинга JWT:', e);
        return null;
    }
}

// ============================================
// ОБНОВЛЕНИЕ ТОКЕНА
// ============================================

async function refreshAccessToken() {
    const refreshToken = getRefreshToken();
    if (!refreshToken) return false;

    try {
        const response = await fetch(`${API_BASE_URL}/users/refresh-token`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ refresh_token: refreshToken })
        });

        if (response.ok) {
            const data = await response.json();
            if (data.access_token) {
                const storage = localStorage.getItem('access_token') ? localStorage : sessionStorage;
                storage.setItem('access_token', data.access_token);
                if (data.refresh_token) storage.setItem('refresh_token', data.refresh_token);

                const payload = parseJwt(data.access_token); // «читает» токен, достаёт оттуда роль (например, buyer) и сохраняет профиль в хранилище
                if (payload) {
                    const userData = {
                        email: payload.sub,
                        role: payload.role,
                        id: payload.id
                    };
                    storage.setItem('user', JSON.stringify(userData));
                    if (userData.role) storage.setItem('user_role', userData.role);
                }
                return true;
            }
        }
        return false;
    } catch (error) {
        console.error('Ошибка обновления токена:', error);
        return false;
    }
}

// ============================================
// ОЧИСТКА ТОКЕНОВ
// ============================================

function clearTokens() {
    ['access_token', 'refresh_token', 'user', 'user_role'].forEach(key => {
        localStorage.removeItem(key);
        sessionStorage.removeItem(key);
    });
}

// ============================================
// УПРАВЛЕНИЕ НАВИГАЦИЕЙ
// ============================================

function updateNavigation() {
    const user = getCurrentUser();
    const role = getUserRole();
    const token = getToken();

    const isBuyer   = token && user && role === 'buyer';
    const isSeller  = token && user && role === 'seller';
    const isAdmin   = token && user && role === 'admin';

    // 1. «Мои товары» — только продавцу
    document.querySelectorAll('a[href*="seller/dashboard.html"]').forEach(link => {
        const li = link.closest('li');
        if (li) li.style.display = isSeller ? '' : 'none';
    });

    // 2. «Админ-панель» — только админу
    document.querySelectorAll('#adminMenuItem').forEach(el => {
        el.style.display = isAdmin ? '' : 'none';
    });

    // 3. «Мои заказы» — только покупателю
    document.querySelectorAll('#ordersMenuItem').forEach(el => {
        el.style.display = isBuyer ? '' : 'none';
    });

    // 4. «Корзина» — только покупателю
    document.querySelectorAll('#cartMenuItem').forEach(el => {
        el.style.display = isBuyer ? '' : 'none';
    });
}

// ============================================
// БЕЙДЖ КОРЗИНЫ
// ============================================

async function updateHeaderCartBadge() {
    const badge = document.getElementById('cartBadge');
    if (!badge) return;

    const token = getToken();
    const user = getCurrentUser();

    if (!token || !user || user.role !== 'buyer') {
        badge.style.display = 'none';
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/cart`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (response.ok) {
            const data = await response.json();
            const count = data.total_quantity || 0;
            if (count > 0) {
                badge.textContent = count;
                badge.style.display = 'inline-block';
            } else {
                badge.style.display = 'none';
            }
        }
    } catch (e) {
        console.warn('Не удалось получить корзину:', e);
    }
}

// ============================================
// ИНИЦИАЛИЗАЦИЯ АВТОРИЗАЦИИ (единая версия)
// ============================================

async function initAuth() {
    const authSection = document.getElementById('authSection');

    const token = getToken();

    if (token) {
        const isValid = await checkTokenValidity();
        if (!isValid) clearTokens();
    }

    // Обновляем секцию авторизации (если она есть на странице)
    if (authSection) updateAuthSection(authSection);

    // Обновляем навигацию — скрываем/показываем пункты меню
    updateNavigation();

    // Обновляем бейдж корзины
    await updateHeaderCartBadge();
    await updateOrdersBadge();
    // Периодическая проверка токена каждые 5 минут
    if (token) {
        setInterval(async () => {
            const currentToken = getToken();
            if (currentToken) {
                const isValid = await checkTokenValidity();
                if (!isValid) {
                    clearTokens();
                    if (authSection) updateAuthSection(authSection);
                    updateNavigation();
                    updateHeaderCartBadge();
                    updateOrdersBadge();
                }
            }
        }, 5 * 60 * 1000);
    }
}


// ============================================
// БЕЙДЖ АКТИВНЫХ ЗАКАЗОВ (с цветом по статусу)
// ============================================

async function updateOrdersBadge() {
    const badge = document.getElementById('ordersBadge');
    if (!badge) return;

    const token = getToken();
    const user = getCurrentUser();

    // Гость или не покупатель — не показываем
    if (!token || !user || user.role !== 'buyer') {
        badge.style.display = 'none';
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/orders/?page=1&page_size=100`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (!response.ok) {
            badge.style.display = 'none';
            return;
        }

        const data = await response.json();
        const orders = data.items || [];

        // Считаем по статусам
        const pendingCount = orders.filter(o => o.status === 'pending').length;
        const readyCount   = orders.filter(o => o.status === 'ready').length;
        const activeCount  = pendingCount + readyCount;

        if (activeCount > 0) {
            badge.textContent = activeCount;
            badge.style.display = 'inline-block';

            if (readyCount > 0) {
                // 🟢 Есть готовые к выдаче — приоритетный цвет
                badge.style.background = '#34c759';
            } else {
                // 🟠 Только собираются
                badge.style.background = '#f39c12';
            }
        } else {
            // Нет активных заказов
            badge.style.display = 'none';
        }
    } catch (e) {
        console.warn('Не удалось получить активные заказы:', e);
        badge.style.display = 'none';
    }
}

// Экспорт
window.initAuth = initAuth;

// ============================================
// ЭКСПОРТ В WINDOW
// ============================================


window.updateAuthSection = updateAuthSection;
window.updateNavigation = updateNavigation;
window.updateHeaderCartBadge = updateHeaderCartBadge;
window.getCurrentUser = getCurrentUser;
window.getUserRole = getUserRole;
window.getUserEmail = getUserEmail;
window.getUserId = getUserId;
window.isAuthenticated = isAuthenticated;
window.getToken = getToken;
window.getRefreshToken = getRefreshToken;
window.checkTokenValidity = checkTokenValidity;
window.refreshAccessToken = refreshAccessToken;
window.parseJwt = parseJwt;
window.clearTokens = clearTokens;
window.logout = logout;
window.updateOrdersBadge = updateOrdersBadge;
console.log('🔐 Auth.js загружен');
console.log('📡 API URL:', API_BASE_URL);
