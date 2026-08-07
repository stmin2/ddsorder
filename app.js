/**
 * DDS Dental Hub - Application Logic
 * Supports Korean/English/Chosung search, Category filter, Cart drawer, Order export.
 */

(function () {
  'use strict';

  // --- Chosung Helper Functions ---
  const CHOSUNG_LIST = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];

  function getChosung(text) {
    if (!text) return '';
    let result = '';
    for (let i = 0; i < text.length; i++) {
      const char = text[i];
      const code = char.charCodeAt(0);
      if (code >= 44032 && code <= 55203) {
        const chosungIndex = Math.floor((code - 44032) / 588);
        result += CHOSUNG_LIST[chosungIndex];
      } else {
        result += char;
      }
    }
    return result.toLowerCase();
  }

  function isChosungOnly(query) {
    const chosungRegex = /^[ㄱ-ㅎ\s]+$/;
    return chosungRegex.test(query);
  }

  // --- Application State ---
  const state = {
    items: window.DDS_ITEMS || [],
    filteredItems: [],
    categories: [],
    manufacturers: [],
    searchQuery: '',
    selectedCategory: 'ALL',
    selectedMfg: 'ALL',
    sortBy: 'no-asc',
    viewMode: 'grid', // 'grid' or 'table'
    currentPage: 1,
    pageSize: 24,
    cart: JSON.parse(localStorage.getItem('dds_cart_items') || '{}')
  };

  // --- DOM Elements ---
  const searchInput = document.getElementById('searchInput');
  const clearSearchBtn = document.getElementById('clearSearchBtn');
  const totalItemCountEl = document.getElementById('totalItemCount');
  const resultCountEl = document.getElementById('resultCount');
  const categoryChipsEl = document.getElementById('categoryChips');
  const mfgFilterEl = document.getElementById('mfgFilter');
  const sortSelectEl = document.getElementById('sortSelect');
  const resetFiltersBtn = document.getElementById('resetFiltersBtn');
  const resultsContainer = document.getElementById('resultsContainer');
  const paginationEl = document.getElementById('pagination');
  
  const viewGridBtn = document.getElementById('viewGridBtn');
  const viewTableBtn = document.getElementById('viewTableBtn');

  const cartDrawerBtn = document.getElementById('cartDrawerBtn');
  const closeDrawerBtn = document.getElementById('closeDrawerBtn');
  const cartDrawer = document.getElementById('cartDrawer');
  const cartDrawerOverlay = document.getElementById('cartDrawerOverlay');
  const cartBadge = document.getElementById('cartBadge');
  const cartEmptyState = document.getElementById('cartEmptyState');
  const cartItemList = document.getElementById('cartItemList');
  const cartItemTypesEl = document.getElementById('cartItemTypes');
  const cartTotalPriceEl = document.getElementById('cartTotalPrice');
  
  const copyOrderTextBtn = document.getElementById('copyOrderTextBtn');
  const exportCsvBtn = document.getElementById('exportCsvBtn');
  const printOrderBtn = document.getElementById('printOrderBtn');
  const clearCartBtn = document.getElementById('clearCartBtn');
  
  const toast = document.getElementById('toast');
  const toastMsg = document.getElementById('toastMsg');

  // --- Initialize App ---
  function init() {
    if (totalItemCountEl) totalItemCountEl.textContent = state.items.length;

    // Extract categories and manufacturers
    extractMetaFilters();

    // Render Filters UI
    renderCategoryChips();
    renderMfgOptions();

    // Event Listeners
    setupEventListeners();

    // Initial Filter & Render
    applyFilters();
    updateCartUI();
  }

  function extractMetaFilters() {
    const catMap = {};
    const mfgSet = new Set();

    state.items.forEach(item => {
      if (item.category) {
        catMap[item.category] = (catMap[item.category] || 0) + 1;
      }
      if (item.manufacturer && item.manufacturer !== '-' && item.manufacturer !== '') {
        mfgSet.add(item.manufacturer.trim());
      }
    });

    // Sort categories by count
    state.categories = Object.keys(catMap)
      .map(cat => ({ name: cat, count: catMap[cat] }))
      .sort((a, b) => b.count - a.count);

    state.manufacturers = Array.from(mfgSet).sort();
  }

  function renderCategoryChips() {
    if (!categoryChipsEl) return;
    categoryChipsEl.innerHTML = '<button class="chip active" data-category="ALL">전체 보기</button>';

    state.categories.forEach(cat => {
      const chip = document.createElement('button');
      chip.className = 'chip';
      chip.dataset.category = cat.name;
      chip.textContent = `${cat.name} (${cat.count})`;
      categoryChipsEl.appendChild(chip);
    });
  }

  function renderMfgOptions() {
    if (!mfgFilterEl) return;
    mfgFilterEl.innerHTML = '<option value="ALL">전체 제조사</option>';
    state.manufacturers.forEach(mfg => {
      const opt = document.createElement('option');
      opt.value = mfg;
      opt.textContent = mfg;
      mfgFilterEl.appendChild(opt);
    });
  }

  // --- Filter & Search Logic ---
  function applyFilters() {
    const rawQuery = state.searchQuery.trim().toLowerCase();
    const isChosung = isChosungOnly(rawQuery);
    const queryTokens = rawQuery.split(/\s+/).filter(Boolean);

    state.filteredItems = state.items.filter(item => {
      // 1. Category Filter
      if (state.selectedCategory !== 'ALL' && item.category !== state.selectedCategory) {
        return false;
      }

      // 2. Manufacturer Filter
      if (state.selectedMfg !== 'ALL' && item.manufacturer !== state.selectedMfg) {
        return false;
      }

      // 3. Search Query Filter
      if (queryTokens.length > 0) {
        if (isChosung) {
          // Compare against item chosung string
          const itemChosung = item.chosung || getChosung(item.search_text);
          return queryTokens.every(token => itemChosung.includes(token));
        } else {
          // Compare against full search_text (name, code, category, spec, manufacturer)
          const targetText = (item.search_text || `${item.no} ${item.category} ${item.code} ${item.name} ${item.spec} ${item.manufacturer}`).toLowerCase();
          return queryTokens.every(token => targetText.includes(token));
        }
      }

      return true;
    });

    // Sort Items
    sortFilteredItems();

    // Reset page to 1
    state.currentPage = 1;

    // Update Counter & Render
    if (resultCountEl) resultCountEl.textContent = state.filteredItems.length;
    renderResults();
    renderPagination();
  }

  function sortFilteredItems() {
    state.filteredItems.sort((a, b) => {
      switch (state.sortBy) {
        case 'name-asc':
          return a.name.localeCompare(b.name, 'ko');
        case 'price-asc':
          return (a.price_num || 0) - (b.price_num || 0);
        case 'price-desc':
          return (b.price_num || 0) - (a.price_num || 0);
        case 'no-asc':
        default:
          return a.no - b.no;
      }
    });
  }

  // --- Render Results ---
  function renderResults() {
    if (!resultsContainer) return;

    if (state.filteredItems.length === 0) {
      resultsContainer.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 4rem 1rem; color: #64748b;">
          <i class="fa-solid fa-magnifying-glass" style="font-size: 3rem; color: #cbd5e1; margin-bottom: 1rem;"></i>
          <h3 style="font-size: 1.1rem; color: #334155; margin-bottom: 0.4rem;">검색 결과가 없습니다</h3>
          <p style="font-size: 0.9rem;">검색어 오탈자를 확인하거나 다른 키워드로 검색해 보세요.</p>
        </div>
      `;
      return;
    }

    const startIdx = (state.currentPage - 1) * state.pageSize;
    const endIdx = startIdx + state.pageSize;
    const pageItems = state.filteredItems.slice(startIdx, endIdx);

    if (state.viewMode === 'grid') {
      resultsContainer.className = 'results-grid';
      resultsContainer.innerHTML = pageItems.map(item => createCardHTML(item)).join('');
    } else {
      resultsContainer.className = 'results-table-wrapper';
      resultsContainer.innerHTML = createTableHTML(pageItems);
    }
  }

  function createCardHTML(item) {
    const isAdded = !!state.cart[item.id];
    return `
      <div class="item-card" data-id="${item.id}">
        <div>
          <div class="card-top">
            <span class="category-badge">${escapeHTML(item.category)}</span>
            <span class="code-tag">No.${item.no} | ${escapeHTML(item.code || '-')}</span>
          </div>
          <h3 class="item-title">${escapeHTML(item.name)}</h3>
          <div class="item-details">
            <div class="detail-row"><span class="label">규격:</span> <span>${escapeHTML(item.spec || '-')}</span></div>
            <div class="detail-row"><span class="label">제조사:</span> <span>${escapeHTML(item.manufacturer || '-')}</span></div>
            <div class="detail-row"><span class="label">단위:</span> <span>${escapeHTML(item.unit || '-')}</span></div>
          </div>
        </div>
        <div class="card-bottom">
          <span class="price-tag">${escapeHTML(item.price)}</span>
          <button class="add-cart-btn ${isAdded ? 'added' : ''}" onclick="window.DDS_APP.toggleCartItem(${item.id})">
            <i class="fa-solid ${isAdded ? 'fa-check' : 'fa-plus'}"></i>
            <span>${isAdded ? '담김' : '담기'}</span>
          </button>
        </div>
      </div>
    `;
  }

  function createTableHTML(items) {
    const rows = items.map(item => {
      const isAdded = !!state.cart[item.id];
      return `
        <tr>
          <td><strong>${item.no}</strong></td>
          <td><span class="category-badge">${escapeHTML(item.category)}</span></td>
          <td><span class="code-tag">${escapeHTML(item.code || '-')}</span></td>
          <td><strong>${escapeHTML(item.name)}</strong></td>
          <td>${escapeHTML(item.spec || '-')}</td>
          <td>${escapeHTML(item.manufacturer || '-')}</td>
          <td>${escapeHTML(item.unit || '-')}</td>
          <td><strong class="price-tag" style="font-size: 0.95rem;">${escapeHTML(item.price)}</strong></td>
          <td>
            <button class="add-cart-btn ${isAdded ? 'added' : ''}" style="padding: 4px 10px; font-size: 0.8rem;" onclick="window.DDS_APP.toggleCartItem(${item.id})">
              <i class="fa-solid ${isAdded ? 'fa-check' : 'fa-plus'}"></i>
              <span>${isAdded ? '담김' : '담기'}</span>
            </button>
          </td>
        </tr>
      `;
    }).join('');

    return `
      <table class="results-table">
        <thead>
          <tr>
            <th>NO</th>
            <th>품목군</th>
            <th>코드</th>
            <th>품목명</th>
            <th>규격</th>
            <th>제조사</th>
            <th>주문단위</th>
            <th>판매가</th>
            <th>주문</th>
          </tr>
        </thead>
        <tbody>
          ${rows}
        </tbody>
      </table>
    `;
  }

  function renderPagination() {
    if (!paginationEl) return;

    const totalPages = Math.ceil(state.filteredItems.length / state.pageSize);
    if (totalPages <= 1) {
      paginationEl.innerHTML = '';
      return;
    }

    let buttonsHTML = '';
    const current = state.currentPage;

    // Previous Button
    buttonsHTML += `<button class="page-btn" ${current === 1 ? 'disabled' : ''} onclick="window.DDS_APP.goToPage(${current - 1})"><i class="fa-solid fa-chevron-left"></i></button>`;

    // Page Numbers
    const startPage = Math.max(1, current - 2);
    const endPage = Math.min(totalPages, current + 2);

    if (startPage > 1) {
      buttonsHTML += `<button class="page-btn" onclick="window.DDS_APP.goToPage(1)">1</button>`;
      if (startPage > 2) buttonsHTML += `<span style="padding: 0 4px; color: #94a3b8;">...</span>`;
    }

    for (let p = startPage; p <= endPage; p++) {
      buttonsHTML += `<button class="page-btn ${p === current ? 'active' : ''}" onclick="window.DDS_APP.goToPage(${p})">${p}</button>`;
    }

    if (endPage < totalPages) {
      if (endPage < totalPages - 1) buttonsHTML += `<span style="padding: 0 4px; color: #94a3b8;">...</span>`;
      buttonsHTML += `<button class="page-btn" onclick="window.DDS_APP.goToPage(${totalPages})">${totalPages}</button>`;
    }

    // Next Button
    buttonsHTML += `<button class="page-btn" ${current === totalPages ? 'disabled' : ''} onclick="window.DDS_APP.goToPage(${current + 1})"><i class="fa-solid fa-chevron-right"></i></button>`;

    paginationEl.innerHTML = buttonsHTML;
  }

  // --- Cart Management ---
  function toggleCartItem(id) {
    const item = state.items.find(i => i.id === id);
    if (!item) return;

    if (state.cart[id]) {
      delete state.cart[id];
      showToast(`'${item.name}' 항목이 주문 목록에서 제외되었습니다.`);
    } else {
      state.cart[id] = {
        item: item,
        quantity: 1
      };
      showToast(`'${item.name}' 항목이 주문 목록에 담겼습니다.`);
    }

    saveCart();
    updateCartUI();
    renderResults(); // Re-render to update added button states
  }

  function updateQuantity(id, change) {
    if (!state.cart[id]) return;
    const newQty = state.cart[id].quantity + change;
    if (newQty <= 0) {
      delete state.cart[id];
    } else {
      state.cart[id].quantity = newQty;
    }

    saveCart();
    updateCartUI();
  }

  function setQuantity(id, qty) {
    if (!state.cart[id]) return;
    const val = parseInt(qty, 10);
    if (isNaN(val) || val <= 0) {
      delete state.cart[id];
    } else {
      state.cart[id].quantity = val;
    }
    saveCart();
    updateCartUI();
  }

  function saveCart() {
    localStorage.setItem('dds_cart_items', JSON.stringify(state.cart));
  }

  function updateCartUI() {
    const keys = Object.keys(state.cart);
    const count = keys.length;

    if (cartBadge) cartBadge.textContent = count;
    if (cartItemTypesEl) cartItemTypesEl.textContent = `${count}종`;

    // Calculate total price
    let totalPrice = 0;
    keys.forEach(id => {
      const entry = state.cart[id];
      totalPrice += (entry.item.price_num || 0) * entry.quantity;
    });

    if (cartTotalPriceEl) {
      cartTotalPriceEl.textContent = `₩ ${totalPrice.toLocaleString()}`;
    }

    if (count === 0) {
      if (cartEmptyState) cartEmptyState.style.display = 'block';
      if (cartItemList) cartItemList.style.display = 'none';
    } else {
      if (cartEmptyState) cartEmptyState.style.display = 'none';
      if (cartItemList) {
        cartItemList.style.display = 'flex';
        cartItemList.innerHTML = keys.map(id => {
          const entry = state.cart[id];
          const it = entry.item;
          return `
            <div class="cart-item">
              <div class="cart-item-top">
                <span class="cart-item-name">${escapeHTML(it.name)}</span>
                <button class="remove-item-btn" onclick="window.DDS_APP.toggleCartItem(${it.id})"><i class="fa-solid fa-xmark"></i></button>
              </div>
              <div class="cart-item-sub">
                코드: ${escapeHTML(it.code || '-')} | 규격: ${escapeHTML(it.spec || '-')} | 단위: ${escapeHTML(it.unit || '-')}
              </div>
              <div class="cart-item-bottom">
                <span style="font-weight: 700; color: var(--price-color); font-size: 0.9rem;">${escapeHTML(it.price)}</span>
                <div class="qty-control">
                  <button class="qty-btn" onclick="window.DDS_APP.updateQuantity(${it.id}, -1)">-</button>
                  <input type="number" class="qty-input" value="${entry.quantity}" min="1" onchange="window.DDS_APP.setQuantity(${it.id}, this.value)">
                  <button class="qty-btn" onclick="window.DDS_APP.updateQuantity(${it.id}, 1)">+</button>
                </div>
              </div>
            </div>
          `;
        }).join('');
      }
    }
  }

  // --- Export Actions ---
  function copyOrderText() {
    const keys = Object.keys(state.cart);
    if (keys.length === 0) {
      showToast('주문서에 담긴 항목이 없습니다.');
      return;
    }

    const now = new Date();
    const dateStr = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0') + ' ' + String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');

    let totalSum = 0;
    let lines = [];
    lines.push(`[치과 재료 주문서 - DDS Order Hub]`);
    lines.push(`작성일시: ${dateStr}`);
    lines.push(`총 담은 품목: ${keys.length}종`);
    lines.push(`----------------------------------------`);

    keys.forEach((id, idx) => {
      const entry = state.cart[id];
      const it = entry.item;
      const subtotal = (it.price_num || 0) * entry.quantity;
      totalSum += subtotal;

      lines.push(`${idx + 1}. [${it.code || '코드없음'}] ${it.name}`);
      lines.push(`   - 규격/제조사: ${it.spec || '-'} (${it.manufacturer || '-'})`);
      lines.push(`   - 수량: ${entry.quantity} ${it.unit || '개'} | 금액: ${it.price} (소계: ₩ ${subtotal.toLocaleString()})`);
    });

    lines.push(`----------------------------------------`);
    lines.push(`예상 총 금액: ₩ ${totalSum.toLocaleString()}`);

    const fullText = lines.join('\n');
    navigator.clipboard.writeText(fullText).then(() => {
      showToast('주문서 텍스트가 클립보드에 복사되었습니다! (카톡/덴올몰에 붙여넣기 가능)');
    }).catch(err => {
      console.error('Clipboard copy failed:', err);
      showToast('복사 실패: 수동으로 선택 복사해 주세요.');
    });
  }

  function exportCSV() {
    const keys = Object.keys(state.cart);
    if (keys.length === 0) {
      showToast('다운로드할 주문 항목이 없습니다.');
      return;
    }

    let csvContent = "\uFEFF"; // UTF-8 BOM for Excel Korean support
    csvContent += "연번,품목군,품목코드,품목명,규격,제조사,주문단위,단가,수량,소계금액\n";

    keys.forEach(id => {
      const entry = state.cart[id];
      const it = entry.item;
      const subtotal = (it.price_num || 0) * entry.quantity;

      const row = [
        it.no,
        `"${(it.category || '').replace(/"/g, '""')}"`,
        `"${(it.code || '').replace(/"/g, '""')}"`,
        `"${(it.name || '').replace(/"/g, '""')}"`,
        `"${(it.spec || '').replace(/"/g, '""')}"`,
        `"${(it.manufacturer || '').replace(/"/g, '""')}"`,
        `"${(it.unit || '').replace(/"/g, '""')}"`,
        `"${it.price}"`,
        entry.quantity,
        `"₩ ${subtotal.toLocaleString()}"`
      ];
      csvContent += row.join(",") + "\n";
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `DDS_Order_Sheet_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('CSV 주문서 파일이 다운로드되었습니다.');
  }

  function printOrder() {
    const keys = Object.keys(state.cart);
    if (keys.length === 0) {
      showToast('인쇄할 주문 항목이 없습니다.');
      return;
    }

    const printWin = window.open('', '_blank');
    const rows = keys.map((id, idx) => {
      const entry = state.cart[id];
      const it = entry.item;
      const subtotal = (it.price_num || 0) * entry.quantity;
      return `
        <tr>
          <td>${idx + 1}</td>
          <td>${escapeHTML(it.category)}</td>
          <td>${escapeHTML(it.code)}</td>
          <td><strong>${escapeHTML(it.name)}</strong></td>
          <td>${escapeHTML(it.spec)}</td>
          <td>${escapeHTML(it.manufacturer)}</td>
          <td>${entry.quantity} (${escapeHTML(it.unit)})</td>
          <td>${escapeHTML(it.price)}</td>
          <td>₩ ${subtotal.toLocaleString()}</td>
        </tr>
      `;
    }).join('');

    printWin.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>DDS 치과 재료 주문서 인쇄</title>
        <style>
          body { font-family: sans-serif; padding: 20px; color: #333; }
          h2 { border-bottom: 2px solid #0f4c81; padding-bottom: 10px; }
          table { width: 100%; border-collapse: collapse; margin-top: 15px; font-size: 13px; }
          th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
          th { background: #f2f2f2; }
          .total { margin-top: 20px; font-size: 16px; text-align: right; font-weight: bold; }
        </style>
      </head>
      <body>
        <h2>DDS 치과 재료 주문서</h2>
        <p>발주 일시: ${new Date().toLocaleString()}</p>
        <table>
          <thead>
            <tr>
              <th>No</th><th>품목군</th><th>코드</th><th>품목명</th><th>규격</th><th>제조사</th><th>수량</th><th>단가</th><th>소계</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
        <p class="total">예상 총 금액: ${cartTotalPriceEl ? cartTotalPriceEl.textContent : ''}</p>
      </body>
      </html>
    `);
    printWin.document.close();
    printWin.focus();
    setTimeout(() => {
      printWin.print();
    }, 250);
  }

  // --- UI Helpers ---
  function showToast(msg) {
    if (!toast || !toastMsg) return;
    toastMsg.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => {
      toast.classList.remove('show');
    }, 3000);
  }

  function escapeHTML(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // --- Event Listeners Setup ---
  function setupEventListeners() {
    // Search input
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        state.searchQuery = e.target.value;
        if (clearSearchBtn) {
          clearSearchBtn.style.display = state.searchQuery ? 'block' : 'none';
        }
        applyFilters();
      });
    }

    if (clearSearchBtn) {
      clearSearchBtn.addEventListener('click', () => {
        if (searchInput) searchInput.value = '';
        state.searchQuery = '';
        clearSearchBtn.style.display = 'none';
        applyFilters();
      });
    }

    // Quick Keyword Buttons
    document.querySelectorAll('.quick-keyword').forEach(btn => {
      btn.addEventListener('click', () => {
        const kw = btn.dataset.keyword;
        if (searchInput) searchInput.value = kw;
        state.searchQuery = kw;
        if (clearSearchBtn) clearSearchBtn.style.display = 'block';
        applyFilters();
      });
    });

    // Category Chips Click
    if (categoryChipsEl) {
      categoryChipsEl.addEventListener('click', (e) => {
        if (e.target.classList.contains('chip')) {
          categoryChipsEl.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
          e.target.classList.add('active');
          state.selectedCategory = e.target.dataset.category;
          applyFilters();
        }
      });
    }

    // Manufacturer & Sort Select
    if (mfgFilterEl) {
      mfgFilterEl.addEventListener('change', (e) => {
        state.selectedMfg = e.target.value;
        applyFilters();
      });
    }

    if (sortSelectEl) {
      sortSelectEl.addEventListener('change', (e) => {
        state.sortBy = e.target.value;
        applyFilters();
      });
    }

    // Reset Filters
    if (resetFiltersBtn) {
      resetFiltersBtn.addEventListener('click', () => {
        if (searchInput) searchInput.value = '';
        state.searchQuery = '';
        state.selectedCategory = 'ALL';
        state.selectedMfg = 'ALL';
        state.sortBy = 'no-asc';

        if (mfgFilterEl) mfgFilterEl.value = 'ALL';
        if (sortSelectEl) sortSelectEl.value = 'no-asc';
        if (clearSearchBtn) clearSearchBtn.style.display = 'none';

        if (categoryChipsEl) {
          categoryChipsEl.querySelectorAll('.chip').forEach(c => {
            c.classList.toggle('active', c.dataset.category === 'ALL');
          });
        }

        applyFilters();
      });
    }

    // View Mode Toggle
    if (viewGridBtn && viewTableBtn) {
      viewGridBtn.addEventListener('click', () => {
        state.viewMode = 'grid';
        viewGridBtn.classList.add('active');
        viewTableBtn.classList.remove('active');
        renderResults();
      });

      viewTableBtn.addEventListener('click', () => {
        state.viewMode = 'table';
        viewTableBtn.classList.add('active');
        viewGridBtn.classList.remove('active');
        renderResults();
      });
    }

    // Cart Drawer Toggle
    if (cartDrawerBtn && closeDrawerBtn && cartDrawerOverlay && cartDrawer) {
      cartDrawerBtn.addEventListener('click', () => {
        cartDrawer.classList.add('active');
        cartDrawerOverlay.classList.add('active');
      });

      closeDrawerBtn.addEventListener('click', () => {
        cartDrawer.classList.remove('active');
        cartDrawerOverlay.classList.remove('active');
      });

      cartDrawerOverlay.addEventListener('click', () => {
        cartDrawer.classList.remove('active');
        cartDrawerOverlay.classList.remove('active');
      });
    }

    // Cart Action Buttons
    if (copyOrderTextBtn) copyOrderTextBtn.addEventListener('click', copyOrderText);
    if (exportCsvBtn) exportCsvBtn.addEventListener('click', exportCSV);
    if (printOrderBtn) printOrderBtn.addEventListener('click', printOrder);
    if (clearCartBtn) {
      clearCartBtn.addEventListener('click', () => {
        if (Object.keys(state.cart).length === 0) return;
        if (confirm('담긴 주문서 품목을 모두 비우시겠습니까?')) {
          state.cart = {};
          saveCart();
          updateCartUI();
          renderResults();
          showToast('주문서가 비워졌습니다.');
        }
      });
    }
  }

  // Expose global methods for inline HTML handlers
  window.DDS_APP = {
    toggleCartItem,
    updateQuantity,
    setQuantity,
    goToPage: (page) => {
      state.currentPage = page;
      renderResults();
      renderPagination();
      window.scrollTo({ top: 300, behavior: 'smooth' });
    }
  };

  // Run on DOM loaded
  document.addEventListener('DOMContentLoaded', init);

})();
