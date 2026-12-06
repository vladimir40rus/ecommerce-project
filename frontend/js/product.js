// ============================================
// PRODUCT.JS - Страница товара + отзывы
// ============================================

// Состояние
let currentProduct = null;
let currentReviews = [];
let editingReviewId = null;   // если редактируем — здесь ID
let selectedGrade = 0;        // выбранная оценка в форме

// ============================================
// ИНИЦИАЛИЗАЦИЯ
// ============================================

async function initProduct() {
    const params = new URLSearchParams(window.location.search);
    const productId = params.get('id');

    if (!productId || isNaN(Number(productId))) {
        showError('❓', 'Товар не указан', 'В адресе нет параметра ?id=...', 'index.html', '🏠 На главную');
        return;
    }

    document.title = `Товар #${productId} - Ecommerce`;

    await loadProduct(productId);
    await loadReviews(productId);
}

// ============================================
// ЗАГРУЗКА ТОВАРА
// ============================================

async function loadProduct(productId) {
    const container = document.getElementById('productView');

    try {
        const response = await fetch(`${API_BASE_URL}/products/${productId}`);

        if (response.status === 404) {
            showError('🔍', 'Товар не найден', 'Возможно, он был удалён', 'index.html', '🏠 На главную');
            return;
        }

        if (!response.ok) {
            throw new Error(`Ошибка ${response.status}`);
        }

        const product = await response.json();
        currentProduct = product;
        renderProduct(product);
        renderBreadcrumbs(product);

    } catch (error) {
        console.error('❌ Ошибка загрузки товара:', error);
        showError('⚠️', 'Не удалось загрузить товар', error.message, null, null);
    }
}

// ============================================
// ОТОБРАЖЕНИЕ ТОВАРА
// ============================================

function renderProduct(product) {
    const container = document.getElementById('productView');
    const user = getCurrentUser();
    const userRole = user ? user.role : 'guest';

    const inStock = product.stock > 0;
    const formattedPrice = Number(product.price).toLocaleString('ru-RU');

    // Картинка
    let imageUrl = 'image/no-image.png';
    if (product.image_url) {
        if (product.image_url.startsWith('/media/')) {
            imageUrl = `${API_BASE_URL}${product.image_url}`;
        } else if (product.image_url.startsWith('http')) {
            imageUrl = product.image_url;
        } else {
            imageUrl = `${API_BASE_URL}/media/products/${product.image_url}`;
        }
    }

    // Кнопка «Купить»
    let buttonHtml = '';

    if (userRole === 'seller') {
        buttonHtml = `
            <div style="text-align: center; padding: 16px; color: #999; font-size: 14px; border: 2px dashed #e8ecf1; border-radius: 12px; width: 100%;">
                🔒 Только для покупателей
            </div>
        `;
    } else if (!inStock) {
        buttonHtml = `
            <button class="btn-buy" disabled>
                ❌ Нет в наличии
            </button>
        `;
    } else if (!user) {
        buttonHtml = `
            <a href="login.html" class="btn-buy" style="background: #f39c12;">
                🔑 Войти для покупки
            </a>
        `;
    } else {
        buttonHtml = `
            <button class="btn-buy" id="buyBtn" onclick="addToCart(${product.id})">
                🛒 Купить в корзину
            </button>
        `;
    }

    // Рейтинг
    const ratingHtml = product.rating > 0
        ? renderStars(product.rating, 'large') +
          `<span class="product-rating-value">${Number(product.rating).toFixed(1)}</span>` +
          `<span class="product-rating-count" id="ratingCount">(${currentReviews.length || 0} отзывов)</span>`
        : `<span class="product-rating-count">Нет отзывов</span>`;

    container.innerHTML = `
        <div class="product-layout">
            <div class="product-image-wrapper">
                <img class="product-image"
                     src="${imageUrl}"
                     alt="${escapeHtml(product.name)}"
                     onerror="this.src='image/no-image.png'">
            </div>

            <div class="product-info">
                <h1 class="product-name">${escapeHtml(product.name)}</h1>

                <div class="product-rating-row">
                    ${ratingHtml}
                </div>

                <div class="product-price">${formattedPrice} ₽</div>

                <div class="product-stock ${inStock ? 'in-stock' : 'out-of-stock'}">
                    ${inStock ? `✅ В наличии (${product.stock} шт.)` : '❌ Нет в наличии'}
                </div>

                <p class="product-description">
                    ${escapeHtml(product.description || 'Описание отсутствует')}
                </p>

                <div class="product-actions">
                    ${buttonHtml}
                    <a href="#reviewsSection" class="btn-reviews-link">
                        📋 Отзывы ↓
                    </a>
                </div>
            </div>
        </div>
    `;
}

// ============================================
// ХЛЕБНЫЕ КРОШКИ
// ============================================

function renderBreadcrumbs(product) {
    const container = document.getElementById('breadcrumbs');
    if (!container) return;

    // Если категория известна — сделаем ссылку
    const categories = {
        4: { name: 'Apple', url: 'apple.html' },
        // добавьте остальные по мере необходимости
    };

    const cat = categories[product.category_id];
    const catHtml = cat
        ? `<a href="${cat.url}">📱 ${cat.name}</a>`
        : `<span>📦 Категория #${product.category_id}</span>`;

    container.innerHTML = `
        <a href="index.html">🏠 Главная</a>
        <span class="separator">/</span>
        ${catHtml}
        <span class="separator">/</span>
        <span class="current">${escapeHtml(product.name)}</span>
    `;
}

// ============================================
// ЗАГРУЗКА ОТЗЫВОВ
// ============================================

async function loadReviews(productId) {
    const container = document.getElementById('reviewsContent');

    try {
        const response = await fetch(`${API_BASE_URL}/products/${productId}/reviews/`);

        if (!response.ok) {
            throw new Error(`Ошибка ${response.status}`);
        }

        const reviews = await response.json();
        currentReviews = reviews;

        const countElement = document.getElementById('ratingCount');
                if (countElement) {
                    const count = reviews.length;
                    // Склоняем слово "отзыв"
                    const word = pluralize(count, 'отзыв', 'отзыва', 'отзывов');
                    countElement.textContent = `(${count} ${word})`;
                }

        renderReviews(reviews);
        updateReviewsTitle(reviews.length);

    } catch (error) {
        console.error('❌ Ошибка загрузки отзывов:', error);
        container.innerHTML = `<div class="reviews-empty">
            <span class="reviews-empty-icon">⚠️</span>
            <p>Не удалось загрузить отзывы</p>
        </div>`;
    }
}

function updateReviewsTitle(count) {
    const title = document.getElementById('reviewsTitle');
    if (!title) return;
    title.textContent = `💬 Отзывы${count > 0 ? ` (${count})` : ''}`;
}

// ============================================
// ОТОБРАЖЕНИЕ ОТЗЫВОВ
// ============================================

function renderReviews(reviews) {
    const container = document.getElementById('reviewsContent');
    const user = getCurrentUser();
    const userId = user ? user.id : null;
    const userRole = user ? user.role : 'guest';

    // Найти мой отзыв
    const myReview = userId
        ? reviews.find(r => r.user_id === userId)
        : null;

    // Определить, что показывать в верхней части
    let topHtml = '';

    if (reviews.length > 0 && currentProduct) {
        topHtml += `
            <div class="reviews-summary">
                <div class="reviews-summary-rating">
                    <div class="reviews-summary-value">${Number(currentProduct.rating).toFixed(1)}</div>
                    ${renderStars(currentProduct.rating, 'large')}
                    <div class="reviews-summary-count">
                        ${reviews.length} ${pluralize(reviews.length, 'отзыв', 'отзыва', 'отзывов')}
                    </div>
                </div>
            </div>
        `;
    }

    // Форма / заглушка
    if (userRole === 'buyer' && !myReview) {
        topHtml += renderReviewForm();
    } else if (userRole === 'buyer' && myReview) {
        topHtml += `
            <div class="review-login-prompt" style="background:#e8f5e9; border-color:#a5d6a7;">
                ✅ Вы уже оставили отзыв на этот товар
            </div>
        `;
    } else if (userRole === 'guest') {
        topHtml += `
            <div class="review-login-prompt">
                🔑 <a href="login.html">Войдите</a>, чтобы оставить отзыв
            </div>
        `;
    }
    // seller / admin — ничего не показываем

    // Список отзывов
    let listHtml = '';
    if (reviews.length === 0) {
        listHtml = `
            <div class="reviews-empty">
                <span class="reviews-empty-icon">📭</span>
                <p>Пока нет отзывов. Будьте первым!</p>
            </div>
        `;
    } else {
        listHtml = `<div class="reviews-list">`;
        reviews.forEach(review => {
            listHtml += renderReviewItem(review, userId);
        });
        listHtml += `</div>`;
    }

    container.innerHTML = topHtml + listHtml;
}
// ============================================
// ИМЯ АВТОРА ОТЗЫВА ИЗ EMAIL
// ============================================

function getDisplayName(review) {
    // У нас нет email в отзыве, но есть user_id.
    // Если текущий пользователь — это его отзыв, берём email из сессии.
    // Если чужой — показываем "Покупатель #N".
    
    const currentUser = getCurrentUser();
    
    // Если это мой отзыв — показываю своё имя из email
    if (currentUser && review.user_id === currentUser.id) {
        return emailToName(currentUser.email);
    }
    
    // Для чужих отзывов — только ID (email мы не видим)
    return `Покупатель #${review.user_id}`;
}

// Превращает email в читаемое имя
function emailToName(email) {
    if (!email) return 'Покупатель';
    
    // Берём часть до @
    const localPart = email.split('@')[0];
    
    // Заменяем разделители на пробелы: ivan.petrov → ivan petrov
    const cleaned = localPart
        .replace(/[._-]+/g, ' ')
        .replace(/\d+/g, '')       // убираем цифры
        .trim();
    
    if (!cleaned) return localPart;   // если было только число — оставляем как есть
    
    // Каждое слово с большой буквы: ivan petrov → Ivan Petrov
    return cleaned
        .split(' ')
        .filter(Boolean)
        .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join(' ');
}


function renderReviewItem(review, currentUserId) {
    const isMine = review.user_id === currentUserId;

    const date = formatDate(review.comment_date);
    const stars = renderStars(review.grade, 'small');

    // ⭐ ИМЯ ИЗ EMAIL
    const authorName = getDisplayName(review);
    const avatarLetter = authorName.charAt(0).toUpperCase();

    const actionsHtml = isMine ? `
        <div class="review-actions">
            <button class="review-action-btn review-action-edit"
                    onclick="startEditReview(${review.id})">
                ✏️ Редактировать
            </button>
            <button class="review-action-btn review-action-delete"
                    onclick="deleteReview(${review.id})">
                🗑️ Удалить
            </button>
        </div>
    ` : '';

    return `
        <div class="review-item ${isMine ? 'my-review' : ''}" id="review-${review.id}">
            <div class="review-header">
                <div class="review-author">
                    <div class="review-author-avatar">${escapeHtml(avatarLetter)}</div>
                    <div class="review-author-info">
                        <span class="review-author-name">
                            ${escapeHtml(authorName)}
                            ${isMine ? '<span class="review-my-badge">Ваш</span>' : ''}
                        </span>
                        <span class="review-date">${date}</span>
                    </div>
                </div>
            </div>

            <div class="review-rating">${stars}</div>

            ${review.comment ? `<p class="review-comment">${escapeHtml(review.comment)}</p>` : ''}

            ${actionsHtml}
        </div>
    `;
}

// ============================================
// ФОРМА ОТЗЫВА
// ============================================

function renderReviewForm() {
    const isEditing = editingReviewId !== null;
    const initialGrade = isEditing
        ? currentReviews.find(r => r.id === editingReviewId)?.grade || 0
        : selectedGrade;

    return `
        <div class="review-form-box">
            <h3>${isEditing ? '✏️ Редактировать отзыв' : '✏️ Оставить отзыв'}</h3>

            <div class="review-form-field">
                <label>Ваша оценка:</label>
                <div class="review-form-stars" id="starsInput">
                    ${renderInteractiveStars(initialGrade)}
                    <span class="review-form-stars-label" id="gradeLabel">
                        ${initialGrade > 0 ? `${initialGrade} из 5` : 'Выберите оценку'}
                    </span>
                </div>
            </div>

            <div class="review-form-field">
                <label>Комментарий:</label>
                <textarea class="review-form-textarea"
                          id="reviewComment"
                          placeholder="Расскажите о товаре...">${isEditing ? escapeHtml(currentReviews.find(r => r.id === editingReviewId)?.comment || '') : ''}</textarea>
            </div>

            <div class="review-form-actions">
                <button class="review-form-btn review-form-btn-primary"
                        id="submitReviewBtn"
                        onclick="submitReview()">
                    ${isEditing ? '💾 Сохранить' : '📤 Отправить отзыв'}
                </button>
                ${isEditing ? `
                    <button class="review-form-btn review-form-btn-cancel"
                            onclick="cancelEditReview()">
                        ❌ Отмена
                    </button>
                ` : ''}
            </div>
        </div>
    `;
}

function renderInteractiveStars(currentGrade) {
    let html = '';
    for (let i = 1; i <= 5; i++) {
        const filled = i <= currentGrade;
        html += `
            <svg viewBox="0 0 24 24"
                 class="star-interactive"
                 data-grade="${i}"
                 onclick="selectGrade(${i})"
                 style="cursor: pointer;">
                <path fill="${filled ? '#f5a623' : '#e0e0e0'}"
                      d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
            </svg>
        `;
    }
    return html;
}

function selectGrade(grade) {
    selectedGrade = grade;

    // Обновить звёзды
    const stars = document.querySelectorAll('#starsInput .star-interactive');
    stars.forEach((star, index) => {
        const path = star.querySelector('path');
        path.setAttribute('fill', index < grade ? '#f5a623' : '#e0e0e0');
    });

    // Обновить подпись
    const label = document.getElementById('gradeLabel');
    if (label) label.textContent = `${grade} из 5`;
}

// ============================================
// СОЗДАНИЕ / РЕДАКТИРОВАНИЕ ОТЗЫВА
// ============================================

async function submitReview() {
    const user = getCurrentUser();
    const token = getToken();

    if (!user || !token) {
        window.location.href = 'login.html';
        return;
    }

    // Валидация
    if (selectedGrade < 1 || selectedGrade > 5) {
        alert('⚠️ Выберите оценку от 1 до 5');
        return;
    }

    const comment = document.getElementById('reviewComment').value.trim();

    const btn = document.getElementById('submitReviewBtn');
    if (btn) {
        btn.disabled = true;
        btn.textContent = '⏳ Отправка...';
    }

    try {
        const isEditing = editingReviewId !== null;
        const url = isEditing
            ? `${API_BASE_URL}/reviews/${editingReviewId}`
            : `${API_BASE_URL}/reviews/`;
        const method = isEditing ? 'PUT' : 'POST';

        const response = await fetch(url, {
            method,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                product_id: currentProduct.id,
                grade: selectedGrade,
                comment: comment || null
            })
        });

        if (response.ok) {
            showToast(isEditing ? '✅ Отзыв обновлён' : '✅ Отзыв добавлен', 'success');

            // Сбросить форму
            editingReviewId = null;
            selectedGrade = 0;

            // Перезагрузить товар (для обновлённого rating) и отзывы
            await loadProduct(currentProduct.id);
            await loadReviews(currentProduct.id);

        } else if (response.status === 401) {
            clearTokens();
            window.location.href = 'login.html';
        } else {
            const data = await response.json().catch(() => ({}));
            throw new Error(data.detail || 'Ошибка отправки');
        }
    } catch (error) {
        console.error('❌ Ошибка отправки отзыва:', error);
        showToast(error.message || 'Не удалось отправить отзыв', 'error');

        if (btn) {
            btn.disabled = false;
            btn.textContent = editingReviewId ? '💾 Сохранить' : '📤 Отправить отзыв';
        }
    }
}

function startEditReview(reviewId) {
    const review = currentReviews.find(r => r.id === reviewId);
    if (!review) return;

    editingReviewId = reviewId;
    selectedGrade = review.grade;

    // Перерисовать секцию
    renderReviews(currentReviews);

    // Прокрутить к форме
    document.getElementById('reviewsSection').scrollIntoView({ behavior: 'smooth' });
}

function cancelEditReview() {
    editingReviewId = null;
    selectedGrade = 0;
    renderReviews(currentReviews);
}

// ============================================
// УДАЛЕНИЕ ОТЗЫВА
// ============================================

async function deleteReview(reviewId) {
    if (!confirm('Удалить отзыв?')) return;

    const token = getToken();
    if (!token) {
        window.location.href = 'login.html';
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/reviews/${reviewId}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (response.ok || response.status === 204) {
            showToast('🗑️ Отзыв удалён', 'success');
            editingReviewId = null;
            selectedGrade = 0;

            // Перезагрузить товар и отзывы
            await loadProduct(currentProduct.id);
            await loadReviews(currentProduct.id);
        } else {
            const data = await response.json().catch(() => ({}));
            throw new Error(data.detail || 'Ошибка удаления');
        }
    } catch (error) {
        console.error('❌ Ошибка удаления отзыва:', error);
        showToast(error.message || 'Не удалось удалить отзыв', 'error');
    }
}

// ============================================
// КОРЗИНА
// ============================================

async function addToCart(productId) {
    const user = getCurrentUser();
    const token = getToken();

    if (!user || !token) {
        window.location.href = 'login.html';
        return;
    }

    const btn = document.getElementById('buyBtn');
    const originalText = btn ? btn.innerHTML : '';

    if (btn) {
        btn.disabled = true;
        btn.innerHTML = '⏳ Добавление...';
    }

    try {
        const response = await fetch(`${API_BASE_URL}/cart/items`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ product_id: productId, quantity: 1 })
        });

        if (response.ok || response.status === 201) {
            if (btn) {
                btn.innerHTML = '✅ В корзине';
                btn.classList.add('buy-success');
                setTimeout(() => {
                    btn.innerHTML = '🛒 Купить в корзину';
                    btn.classList.remove('buy-success');
                    btn.disabled = false;
                }, 2000);
            }
            updateHeaderCartBadge();
            showToast('✅ Добавлено в корзину', 'success');
        } else if (response.status === 401) {
            clearTokens();
            window.location.href = 'login.html';
        } else {
            const data = await response.json().catch(() => ({}));
            throw new Error(data.detail || 'Ошибка добавления');
        }
    } catch (error) {
        console.error('❌ Ошибка добавления в корзину:', error);
        showToast(error.message || 'Не удалось добавить товар', 'error');
        if (btn) {
            btn.innerHTML = originalText;
            btn.disabled = false;
        }
    }
}

// ============================================
// SVG-ЗВЁЗДЫ
// ============================================

function renderStars(rating, size = 'normal') {
    const sizeClass = size === 'large' ? 'stars-large' : size === 'small' ? 'stars-small' : '';
    const value = Number(rating) || 0;

    let html = `<span class="stars ${sizeClass}">`;
    for (let i = 1; i <= 5; i++) {
        const diff = value - (i - 1);   // сколько от i-й звезды закрашено (0..1)
        let fillColor;

        if (diff >= 1) {
            fillColor = '#f5a623';       // полная
        } else if (diff >= 0.5) {
            fillColor = '#f5a623';       // для простоты считаем полной, если >= 0.5
            // (если нужно — сделаем половинку через SVG-градиент)
        } else {
            fillColor = '#e0e0e0';       // пустая
        }

        html += `
            <svg viewBox="0 0 24 24">
                <path fill="${fillColor}"
                      d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
            </svg>
        `;
    }
    html += `</span>`;
    return html;
}

// ============================================
// ВСПОМОГАТЕЛЬНЫЕ
// ============================================

function formatDate(isoString) {
    if (!isoString) return '—';
    try {
        const date = new Date(isoString);
        return date.toLocaleDateString('ru-RU', {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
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
    div.textContent = str == null ? '' : str;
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

function showError(icon, title, text, linkHref, linkText) {
    const container = document.getElementById('productView');
    const reviewsSection = document.getElementById('reviewsSection');
    if (reviewsSection) reviewsSection.style.display = 'none';

    const actionHtml = linkHref
        ? `<a href="${linkHref}" style="display:inline-block; padding:12px 28px; background:#007aff; color:#fff; border-radius:10px; text-decoration:none; font-weight:600;">${linkText}</a>`
        : '';

    container.innerHTML = `
        <div class="product-error">
            <span class="product-error-icon">${icon}</span>
            <h2 class="product-error-title">${escapeHtml(title)}</h2>
            <p class="product-error-text">${escapeHtml(text)}</p>
            ${actionHtml}
        </div>
    `;
}

// ============================================
// ИНИЦИАЛИЗАЦИЯ
// ============================================

document.addEventListener('DOMContentLoaded', async () => {
    console.log('🚀 Страница товара загружена');
    await initAuth();
    await initProduct();
    console.log('✅ Страница товара готова');
});