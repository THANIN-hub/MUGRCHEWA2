let db = loadStore();
let cart = [];
let selectedMember = null;
let currentCategory = 'ALL';

function switchPage(pageId, btn) {
    db = loadStore();
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
    document.getElementById(`page-${pageId}`).classList.add('active');
    if (btn) btn.classList.add('active');
    refreshAllViews();
}

function refreshAllViews() {
    db = loadStore();
    const todaySales = db.salesHistory.reduce((sum, s) => sum + s.total, 0);
    const lowStockItems = db.products.filter(p => p.stock <= 10);
    const totalPoints = db.members.reduce((sum, m) => sum + m.points, 0);

    document.getElementById('stat-today-sales').innerText = `฿${todaySales.toFixed(2)}`;
    document.getElementById('stat-low-stock').innerText = `${lowStockItems.length} รายการ`;
    document.getElementById('stat-total-points').innerText = `${totalPoints} แต้ม`;

    // Dashboard Recent Sales
    document.getElementById('dash-recent-sales').innerHTML = db.salesHistory.slice(0, 5).map(s => `
        <tr>
            <td><strong>${s.receiptNo}</strong></td>
            <td>${s.memberName}</td>
            <td>฿${s.total.toFixed(2)}</td>
            <td><span class="badge badge-yellow">+${s.pointsEarned} แต้ม</span></td>
        </tr>
    `).join('') || '<tr><td colspan="4" style="text-align:center;color:#64748b">ยังไม่มีรายการขายวันนี้</td></tr>';

    // Dashboard Stock Alerts
    document.getElementById('dash-stock-alerts').innerHTML = lowStockItems.map(p => `
        <div style="display:flex;justify-content:space-between;padding:10px;background:#fef2f2;border-radius:10px;margin-bottom:8px">
            <span>${p.icon || '📦'} <strong>${p.name}</strong></span>
            <span class="badge badge-red">เหลือ ${p.stock} ชิ้น</span>
        </div>
    `).join('') || '<p style="color:#16a34a;font-size:0.9rem">✅ สต็อกสินค้าทุกรายการอยู่ในเกณฑ์ปกติ</p>';

    // Products Table
    document.getElementById('product-table-body').innerHTML = db.products.map(p => `
        <tr>
            <td>${p.sku}</td>
            <td>${p.icon || '📦'} <strong>${p.name}</strong></td>
            <td>${p.category}</td>
            <td>฿${p.price.toFixed(2)}</td>
            <td><strong>${p.stock}</strong></td>
            <td>${p.stock <= 10 ? '<span class="badge badge-red">ใกล้หมด</span>' : '<span class="badge badge-green">ปกติ</span>'}</td>
        </tr>
    `).join('');

    // Members Table
    document.getElementById('member-table-body').innerHTML = db.members.map(m => `
        <tr>
            <td>${m.code}</td>
            <td><strong>${m.name}</strong></td>
            <td>${m.phone}</td>
            <td><span class="badge badge-yellow">⭐ ${m.points} แต้ม</span></td>
        </tr>
    `).join('');

    // Rewards Grid
    document.getElementById('reward-grid').innerHTML = db.rewards.map(r => `
        <div class="card">
            <div style="font-size:2rem;margin-bottom:8px">${r.icon || '🎁'}</div>
            <h4>${r.name}</h4>
            <p style="margin:6px 0;color:#d97706;font-weight:700">ใช้ ${r.pointsRequired} แต้ม</p>
            <small style="color:#64748b">คงเหลือ ${r.stock} สิทธิ์</small>
        </div>
    `).join('');

    // Redeem History
    document.getElementById('redeem-history-body').innerHTML = db.vouchers.map(v => `
        <tr>
            <td><strong>${v.code}</strong></td>
            <td>${v.memberName}</td>
            <td>${v.rewardName}</td>
            <td>-${v.pointsUsed} แต้ม</td>
            <td><span class="badge badge-green">${v.status}</span></td>
        </tr>
    `).join('') || '<tr><td colspan="5" style="text-align:center;color:#64748b">ยังไม่มีรายการแลกของรางวัล</td></tr>';

    // Sales History
    document.getElementById('history-table-body').innerHTML = db.salesHistory.map(s => `
        <tr>
            <td><strong>${s.receiptNo}</strong></td>
            <td>${s.memberName}</td>
            <td>฿${s.total.toFixed(2)}</td>
            <td>+${s.pointsEarned} แต้ม</td>
            <td>${s.time}</td>
        </tr>
    `).join('') || '<tr><td colspan="5" style="text-align:center;color:#64748b">ยังไม่มีรายการขาย</td></tr>';
}

function selectCategory(cat, btn) {
    currentCategory = cat;
    document.querySelectorAll('.pill').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    filterProducts();
}

function renderProducts(list = db.products) {
    const grid = document.getElementById('product-grid');
    grid.innerHTML = list.map(p => `
        <div class="product-card" onclick="addToCart(${p.id})">
            <div class="product-emoji">${p.icon || '🛍️'}</div>
            <div class="product-meta">
                <span>${p.sku}</span>
                <span style="color:${p.stock <= 10 ? '#dc2626' : '#64748b'}">เหลือ ${p.stock}</span>
            </div>
            <h4>${p.name}</h4>
            <div class="product-footer">
                <div class="product-price">฿${p.price.toFixed(2)}</div>
                <div class="add-btn-circle">+</div>
            </div>
        </div>
    `).join('');
}

function filterProducts() {
    const keyword = document.getElementById('search-product').value.toLowerCase();
    const filtered = db.products.filter(p =>
        (currentCategory === 'ALL' || p.category === currentCategory) &&
        (p.name.toLowerCase().includes(keyword) || p.sku.toLowerCase().includes(keyword))
    );
    renderProducts(filtered);
}

function addToCart(productId) {
    const product = db.products.find(p => p.id === productId);
    if (!product || product.stock <= 0) return showToast('สินค้าหมดสต็อกแล้ว', 'error');

    const existing = cart.find(item => item.id === productId);
    if (existing) {
        if (existing.qty >= product.stock) return showToast('จำนวนสินค้าเกินสต็อกที่มี', 'error');
        existing.qty++;
    } else {
        cart.push({ ...product, qty: 1 });
    }
    updateCartUI();
}

function clearCart() {
    if (cart.length === 0) return;
    cart = [];
    updateCartUI();
    showToast('ล้างรายการในตะกร้าแล้ว');
}

function updateCartUI() {
    const container = document.getElementById('cart-items');
    if (cart.length === 0) {
        container.innerHTML = '<div class="empty-cart-state">🛒 ยังไม่มีสินค้าในตะกร้า<br><small>คลิกที่การ์ดสินค้าด้านซ้ายเพื่อเพิ่มรายการ</small></div>';
    } else {
        container.innerHTML = cart.map(item => `
            <div class="cart-item">
                <div>
                    <strong>${item.name}</strong><br>
                    <small style="color:#64748b">฿${item.price} x ${item.qty} = ฿${(item.price * item.qty).toFixed(2)}</small>
                </div>
                <div class="qty-controls">
                    <button onclick="changeQty(${item.id}, -1)">-</button>
                    <span>${item.qty}</span>
                    <button onclick="changeQty(${item.id}, 1)">+</button>
                </div>
            </div>
        `).join('');
    }

    const total = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
    const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);
    const points = selectedMember ? Math.floor(total / 20) : 0;

    document.getElementById('cart-count').innerText = `${totalQty} ชิ้น`;
    document.getElementById('cart-total').innerText = `฿${total.toFixed(2)}`;
    document.getElementById('earn-points').innerText = `+${points} แต้ม`;
}

function changeQty(productId, delta) {
    const idx = cart.findIndex(i => i.id === productId);
    if (idx === -1) return;
    const product = db.products.find(p => p.id === productId);
    if (delta > 0 && product && cart[idx].qty >= product.stock) {
        return showToast('สินค้าในสต็อกไม่เพียงพอ', 'error');
    }
    cart[idx].qty += delta;
    if (cart[idx].qty <= 0) cart.splice(idx, 1);
    updateCartUI();
}

function quickSelectMember(phone) {
    document.getElementById('member-phone').value = phone;
    findMember();
}

function findMember() {
    db = loadStore();
    const phone = document.getElementById('member-phone').value.trim();
    selectedMember = db.members.find(m => m.phone === phone) || null;
    const infoBox = document.getElementById('member-info');

    if (selectedMember) {
        infoBox.classList.add('found');
        infoBox.innerHTML = `✅ สมาชิก: <strong>${selectedMember.name}</strong> (มี ${selectedMember.points} แต้ม)`;
        showToast(`เลือกสมาชิก: ${selectedMember.name}`);
    } else {
        infoBox.classList.remove('found');
        infoBox.innerHTML = `👤 ไม่พบเบอร์สมาชิก (คิดเป็นลูกค้าทั่วไป)`;
        if (phone) showToast('ไม่พบเบอร์สมาชิกในระบบ', 'error');
    }
    updateCartUI();
}

async function processCheckout() {
    if (cart.length === 0) return showToast('กรุณาเลือกสินค้าลงตะกร้าก่อนชำระเงิน', 'error');

    const totalAmount = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
    const pointsEarned = selectedMember ? Math.floor(totalAmount / 20) : 0;
    const receiptNo = 'REC-' + Date.now().toString().slice(-6);
    const nowStr = new Date().toLocaleTimeString('th-TH');
    const dateStr = new Date().toLocaleDateString('th-TH') + ' ' + nowStr;

    const payload = {
        memberId: selectedMember ? selectedMember.id : null,
        staffId: 1,
        paymentMethod: 'CASH',
        items: cart.map(c => ({ productId: c.id, quantity: c.qty, unitPrice: c.price }))
    };

    try {
        await fetch(`${API_BASE_URL}/checkout`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
    } catch (e) {}

    cart.forEach(item => {
        const p = db.products.find(prod => prod.id === item.id);
        if (p) p.stock -= item.qty;
    });

    if (selectedMember) {
        const memberInDb = db.members.find(m => m.id === selectedMember.id);
        if (memberInDb) memberInDb.points += pointsEarned;
        if (pointsEarned > 0) {
            db.pointTransactions.unshift({
                id: Date.now(),
                memberId: selectedMember.id,
                title: `ซื้อสินค้าใบเสร็จ ${receiptNo} (฿${totalAmount})`,
                type: 'EARN',
                points: pointsEarned,
                time: nowStr
            });
        }
    }

    db.salesHistory.unshift({
        receiptNo,
        memberName: selectedMember ? selectedMember.name : 'ลูกค้าทั่วไป',
        total: totalAmount,
        pointsEarned,
        time: nowStr
    });

    saveStore(db);

    // แสดง Modal ใบเสร็จรับเงิน
    document.getElementById('rec-no').innerText = `เลขที่ใบเสร็จ: ${receiptNo}`;
    document.getElementById('rec-date').innerText = `วันที่: ${dateStr}`;
    document.getElementById('rec-member').innerText = selectedMember ? `สมาชิก: ${selectedMember.name} (${selectedMember.phone})` : 'ลูกค้าทั่วไป';
    document.getElementById('rec-items').innerHTML = cart.map(i => `
        <div class="receipt-item-row">
            <span>${i.name} x${i.qty}</span>
            <span>฿${(i.price * i.qty).toFixed(2)}</span>
        </div>
    `).join('');
    document.getElementById('rec-total').innerText = `฿${totalAmount.toFixed(2)}`;
    document.getElementById('rec-points').innerText = pointsEarned;
    document.getElementById('receipt-modal').style.display = 'flex';

    cart = [];
    selectedMember = null;
    document.getElementById('member-phone').value = '';
    const infoBox = document.getElementById('member-info');
    infoBox.classList.remove('found');
    infoBox.innerText = '👤 ลูกค้าทั่วไป (กรอกเบอร์โทรเพื่อสะสมแต้ม)';
    updateCartUI();
    renderProducts();
    refreshAllViews();
}

function closeReceiptModal() {
    document.getElementById('receipt-modal').style.display = 'none';
}

renderProducts();
updateCartUI();
refreshAllViews();