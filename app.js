let db = loadStore();
let cart = [];
let selectedMember = null;

function switchPage(pageId, btn) {
    db = loadStore(); // โหลดข้อมูลล่าสุดเผื่อมีการสมัคร/แลกแต้มจากฝั่ง User
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
    document.getElementById(`page-${pageId}`).classList.add('active');
    if (btn) btn.classList.add('active');
    refreshAllViews();
}

function refreshAllViews() {
    db = loadStore();
    const todaySales = db.salesHistory.reduce((sum, s) => sum + s.total, 0);
    const lowStockCount = db.products.filter(p => p.stock <= 10).length;
    const totalPoints = db.members.reduce((sum, m) => sum + m.points, 0);

    document.getElementById('stat-today-sales').innerText = `฿${todaySales.toFixed(2)}`;
    document.getElementById('stat-low-stock').innerText = `${lowStockCount} รายการ`;
    document.getElementById('stat-total-points').innerText = `${totalPoints} แต้ม`;

    document.getElementById('product-table-body').innerHTML = db.products.map(p => `
        <tr>
            <td>${p.sku}</td>
            <td>${p.name}</td>
            <td>${p.category}</td>
            <td>฿${p.price.toFixed(2)}</td>
            <td style="color:${p.stock <= 10 ? '#dc2626' : 'inherit'};font-weight:600">${p.stock}</td>
        </tr>
    `).join('');

    document.getElementById('member-table-body').innerHTML = db.members.map(m => `
        <tr>
            <td>${m.code}</td>
            <td>${m.name}</td>
            <td>${m.phone}</td>
            <td><strong style="color:#d97706">${m.points} แต้ม</strong></td>
        </tr>
    `).join('');

    document.getElementById('reward-grid').innerHTML = db.rewards.map(r => `
        <div class="card kpi-yellow">
            <h4>${r.name}</h4>
            <p style="margin:8px 0;color:#d97706;font-weight:600">ใช้ ${r.pointsRequired} แต้ม</p>
            <small>คงเหลือ ${r.stock} สิทธิ์</small>
        </div>
    `).join('');

    document.getElementById('redeem-history-body').innerHTML = db.vouchers.map(v => `
        <tr>
            <td><strong>${v.code}</strong></td>
            <td>${v.memberName}</td>
            <td>${v.rewardName}</td>
            <td>-${v.pointsUsed} แต้ม</td>
            <td><span style="color:#16a34a;font-weight:600">${v.status}</span></td>
        </tr>
    `).join('') || '<tr><td colspan="5" style="text-align:center;color:#6b7280">ยังไม่มีรายการแลกของรางวัล</td></tr>';

    document.getElementById('history-table-body').innerHTML = db.salesHistory.map(s => `
        <tr>
            <td>${s.receiptNo}</td>
            <td>${s.memberName}</td>
            <td>฿${s.total.toFixed(2)}</td>
            <td>+${s.pointsEarned} แต้ม</td>
            <td>${s.time}</td>
        </tr>
    `).join('') || '<tr><td colspan="5" style="text-align:center;color:#6b7280">ยังไม่มีรายการขาย</td></tr>';
}

function renderProducts(list = db.products) {
    const grid = document.getElementById('product-grid');
    grid.innerHTML = list.map(p => `
        <div class="product-card" onclick="addToCart(${p.id})">
            <small style="color:#6b7280">${p.sku} | คงเหลือ ${p.stock}</small>
            <h4 style="margin:6px 0">${p.name}</h4>
            <div class="product-price">฿${p.price.toFixed(2)}</div>
        </div>
    `).join('');
}

function filterProducts() {
    const keyword = document.getElementById('search-product').value.toLowerCase();
    const cat = document.getElementById('filter-category').value;
    const filtered = db.products.filter(p => 
        (cat === 'ALL' || p.category === cat) &&
        (p.name.toLowerCase().includes(keyword) || p.sku.toLowerCase().includes(keyword))
    );
    renderProducts(filtered);
}

function addToCart(productId) {
    const product = db.products.find(p => p.id === productId);
    if (!product || product.stock <= 0) return alert('สินค้าหมดสต็อก');

    const existing = cart.find(item => item.id === productId);
    if (existing) {
        if (existing.qty >= product.stock) return alert('จำนวนเกินสต็อกที่มี');
        existing.qty++;
    } else {
        cart.push({ ...product, qty: 1 });
    }
    updateCartUI();
}

function updateCartUI() {
    const container = document.getElementById('cart-items');
    container.innerHTML = cart.map(item => `
        <div class="cart-item">
            <div>
                <strong>${item.name}</strong><br>
                <small>฿${item.price} x ${item.qty}</small>
            </div>
            <div>
                <button onclick="changeQty(${item.id}, -1)">-</button>
                <span style="margin:0 8px">${item.qty}</span>
                <button onclick="changeQty(${item.id}, 1)">+</button>
            </div>
        </div>
    `).join('');

    const total = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
    const points = selectedMember ? Math.floor(total / 20) : 0;

    document.getElementById('cart-total').innerText = `฿${total.toFixed(2)}`;
    document.getElementById('earn-points').innerText = `${points} แต้ม`;
}

function changeQty(productId, delta) {
    const idx = cart.findIndex(i => i.id === productId);
    if (idx === -1) return;
    cart[idx].qty += delta;
    if (cart[idx].qty <= 0) cart.splice(idx, 1);
    updateCartUI();
}

function findMember() {
    db = loadStore();
    const phone = document.getElementById('member-phone').value.trim();
    selectedMember = db.members.find(m => m.phone === phone) || null;
    const infoBox = document.getElementById('member-info');
    
    if (selectedMember) {
        infoBox.innerHTML = `สมาชิก: <strong>${selectedMember.name}</strong> (แต้มปัจจุบัน: ${selectedMember.points} แต้ม)`;
    } else {
        infoBox.innerHTML = `ไม่พบเบอร์สมาชิก (คิดเป็นลูกค้าทั่วไป)`;
    }
    updateCartUI();
}

async function processCheckout() {
    if (cart.length === 0) return alert('กรุณาเลือกสินค้าลงตะกร้าก่อนชำระเงิน');

    const totalAmount = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
    const pointsEarned = selectedMember ? Math.floor(totalAmount / 20) : 0;
    const receiptNo = 'REC-' + Date.now().toString().slice(-6);
    const nowStr = new Date().toLocaleTimeString('th-TH');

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
    } catch (e) {
        // อัปเดตลง LocalStorage เพื่อให้ฝั่ง User Portal เห็นแต้มที่เพิ่มขึ้นทันที
    }

    cart.forEach(item => {
        const p = db.products.find(prod => prod.id === item.id);
        if (p) p.stock -= item.qty;
    });

    if (selectedMember) {
        const memberInDb = db.members.find(m => m.id === selectedMember.id);
        if (memberInDb) {
            memberInDb.points += pointsEarned;
        }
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

    alert(`ชำระเงินสำเร็จ! (${receiptNo})
ยอดรวม: ฿${totalAmount.toFixed(2)}
ได้รับแต้มสะสม: ${pointsEarned} แต้ม`);
    cart = [];
    selectedMember = null;
    document.getElementById('member-phone').value = '';
    document.getElementById('member-info').innerText = 'ลูกค้าทั่วไป (ไม่ได้สะสมแต้ม)';
    updateCartUI();
    renderProducts();
    refreshAllViews();
}

renderProducts();
refreshAllViews();
