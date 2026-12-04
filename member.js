let currentUser = null;

function toggleAuthMode(mode, btn) {
    document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('login-form').style.display = mode === 'login' ? 'block' : 'none';
    document.getElementById('register-form').style.display = mode === 'register' ? 'block' : 'none';
}

function quickMemberLogin(phone) {
    document.getElementById('login-phone').value = phone;
    const db = loadStore();
    const found = db.members.find(m => m.phone === phone);
    if (found) {
        currentUser = found;
        showToast(`ยินดีต้อนรับคุณ ${found.name}`);
        renderMemberPortal();
    }
}

function handleMemberLogin(e) {
    e.preventDefault();
    const phone = document.getElementById('login-phone').value.trim();
    const db = loadStore();
    const found = db.members.find(m => m.phone === phone);
    if (!found) {
        return showToast('ไม่พบเบอร์โทรศัพท์นี้ในระบบ กรุณาสมัครสมาชิกใหม่', 'error');
    }
    currentUser = found;
    showToast(`เข้าสู่ระบบสำเร็จ ยินดีต้อนรับ ${found.name}`);
    renderMemberPortal();
}

function handleMemberRegister(e) {
    e.preventDefault();
    const name = document.getElementById('reg-name').value.trim();
    const phone = document.getElementById('reg-phone').value.trim();
    const db = loadStore();

    if (db.members.some(m => m.phone === phone)) {
        return showToast('เบอร์โทรศัพท์นี้เป็นสมาชิกอยู่แล้ว', 'error');
    }

    const newMember = {
        id: Date.now(),
        code: 'MEM-' + Math.floor(10000 + Math.random() * 90000),
        name,
        phone,
        points: 10
    };

    db.members.push(newMember);
    db.pointTransactions.unshift({
        id: Date.now(),
        memberId: newMember.id,
        title: 'โบนัสต้อนรับสมาชิกใหม่',
        type: 'EARN',
        points: 10,
        time: new Date().toLocaleTimeString('th-TH')
    });
    saveStore(db);

    showToast(`สมัครสมาชิกสำเร็จ! รับฟรี 10 แต้มต้อนรับ`);
    currentUser = newMember;
    renderMemberPortal();
}

function handleMemberLogout() {
    currentUser = null;
    document.getElementById('auth-section').style.display = 'block';
    document.getElementById('dashboard-section').style.display = 'none';
    showToast('ออกจากระบบเรียบร้อยแล้ว');
}

function switchUserTab(tabId, btn) {
    document.querySelectorAll('.user-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.user-tab-content').forEach(c => c.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(`tab-${tabId}`).classList.add('active');
    renderMemberPortal();
}

function copyVoucherCode(code) {
    navigator.clipboard.writeText(code);
    showToast(`คัดลอกรหัสคูปอง ${code} แล้ว`);
}

function renderMemberPortal() {
    if (!currentUser) return;
    const db = loadStore();
    currentUser = db.members.find(m => m.id === currentUser.id) || currentUser;

    document.getElementById('auth-section').style.display = 'none';
    document.getElementById('dashboard-section').style.display = 'block';

    document.getElementById('user-name').innerText = currentUser.name;
    document.getElementById('user-phone').innerText = `เบอร์โทรศัพท์: ${currentUser.phone}`;
    document.getElementById('user-code').innerText = currentUser.code;
    document.getElementById('user-points').innerText = currentUser.points;

    // คำนวณแถบ Progress Bar เทียบกับของรางวัลที่ใช้แต้มสูงสุด (50 แต้ม)
    const maxGoal = 50;
    const pct = Math.min(100, Math.round((currentUser.points / maxGoal) * 100));
    document.getElementById('progress-bar-fill').style.width = `${pct}%`;
    document.getElementById('progress-percent').innerText = `${pct}%`;
    document.getElementById('progress-label').innerText = currentUser.points >= 15
        ? '🎉 คุณมีแต้มเพียงพอสำหรับแลกของรางวัลแล้ว!'
        : `สะสมอีก ${15 - currentUser.points} แต้ม เพื่อแลกสิทธิ์ส่วนลดแรก`;

    // 1. รายการของรางวัล
    document.getElementById('user-rewards-list').innerHTML = db.rewards.map(r => {
        const canRedeem = currentUser.points >= r.pointsRequired && r.stock > 0;
        return `
            <div class="reward-item-card">
                <div>
                    <div style="font-size:2.2rem;margin-bottom:8px">${r.icon || '🎁'}</div>
                    <h4>${r.name}</h4>
                    <p style="color:#d97706;font-weight:700;margin:6px 0">ใช้ ${r.pointsRequired} แต้ม</p>
                    <small style="color:#64748b">คงเหลือ ${r.stock} สิทธิ์</small>
                </div>
                <button class="btn-redeem" ${canRedeem ? '' : 'disabled'} onclick="redeemByUser(${r.id})">
                    ${r.stock <= 0 ? 'สิทธิ์เต็มแล้ว' : (currentUser.points >= r.pointsRequired ? 'แลกของรางวัล' : `ขาดอีก ${r.pointsRequired - currentUser.points} แต้ม`)}
                </button>
            </div>
        `;
    }).join('');

    // 2. คูปองที่แลกแล้ว
    const myVouchers = db.vouchers.filter(v => v.memberId === currentUser.id);
    document.getElementById('user-vouchers-list').innerHTML = myVouchers.map(v => `
        <div class="voucher-card">
            <div>
                <h4>${v.rewardName}</h4>
                <small style="color:#64748b">แลกเมื่อ: ${v.time} | แสดงรหัสที่เคาน์เตอร์ร้าน</small>
            </div>
            <div class="voucher-code-box" onclick="copyVoucherCode('${v.code}')" title="คลิกเพื่อคัดลอก">
                ${v.code} 📋
            </div>
        </div>
    `).join('') || '<div class="card" style="text-align:center;color:#64748b">ยังไม่มีคูปองของรางวัลที่แลก</div>';

    // 3. ประวัติแต้ม
    const myHistory = db.pointTransactions.filter(t => t.memberId === currentUser.id);
    document.getElementById('user-history-body').innerHTML = myHistory.map(h => `
        <tr>
            <td>${h.time}</td>
            <td>${h.title}</td>
            <td style="font-weight:700;color:${h.type === 'EARN' ? '#16a34a' : '#dc2626'}">
                ${h.type === 'EARN' ? '+' : '-'}${h.points} แต้ม
            </td>
        </tr>
    `).join('') || '<tr><td colspan="3" style="text-align:center;color:#64748b">ยังไม่มีประวัติรายการ</td></tr>';
}

async function redeemByUser(rewardId) {
    const db = loadStore();
    const member = db.members.find(m => m.id === currentUser.id);
    const reward = db.rewards.find(r => r.id === rewardId);

    if (!member || !reward) return;
    if (member.points < reward.pointsRequired) return showToast('แต้มสะสมไม่เพียงพอ', 'error');
    if (reward.stock <= 0) return showToast('ของรางวัลหมดแล้ว', 'error');

    try {
        await fetch(`${API_BASE_URL}/redeem`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ memberId: member.id, rewardId: reward.id })
        });
    } catch (e) {}

    const voucherCode = 'VCH-' + Math.random().toString(36).substring(2, 7).toUpperCase();
    const nowStr = new Date().toLocaleTimeString('th-TH');

    member.points -= reward.pointsRequired;
    reward.stock -= 1;

    db.vouchers.unshift({
        id: Date.now(),
        code: voucherCode,
        memberId: member.id,
        memberName: member.name,
        rewardName: reward.name,
        pointsUsed: reward.pointsRequired,
        status: 'พร้อมใช้งาน',
        time: nowStr
    });

    db.pointTransactions.unshift({
        id: Date.now() + 1,
        memberId: member.id,
        title: `แลกของรางวัล: ${reward.name} (${voucherCode})`,
        type: 'REDEEM',
        points: reward.pointsRequired,
        time: nowStr
    });

    saveStore(db);
    showToast(`แลกของรางวัลสำเร็จ! รหัสคูปองคือ ${voucherCode}`);
    renderMemberPortal();
}