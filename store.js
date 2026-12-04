const API_BASE_URL = 'http://localhost:8080/api/pos';
const STORAGE_KEY = 'MUCK_ARCHEEWA_POS_DB_V2';

const defaultData = {
    products: [
        { id: 1, sku: 'MVC-001', name: 'อเมริกาโน่เย็น (มัคอาชีวะ)', category: 'เครื่องดื่ม', price: 45, stock: 50 },
        { id: 2, sku: 'MVC-002', name: 'ชาไทยโบราณสูตรวิทยาลัย', category: 'เครื่องดื่ม', price: 40, stock: 40 },
        { id: 3, sku: 'MVC-003', name: 'ครัวซองต์เนยสด', category: 'เบเกอรี่', price: 55, stock: 8 },
        { id: 4, sku: 'MVC-004', name: 'แก้วเซรามิก ตรา ม.อ.ค.', category: 'สินค้าที่ระลึก', price: 150, stock: 25 }
    ],
    members: [
        { id: 1, code: 'MEM-69001', name: 'นางสาวสมหญิง รักเรียน', phone: '0812345678', points: 45 },
        { id: 2, code: 'MEM-69002', name: 'นายสมชาย ใจดี', phone: '0898765432', points: 120 }
    ],
    rewards: [
        { id: 1, name: 'ฟรี! เครื่องดื่มเย็น 1 แก้ว', pointsRequired: 20, stock: 100 },
        { id: 2, name: 'กระเป๋าผ้าลดโลกร้อน มัคอาชีวะ', pointsRequired: 50, stock: 30 },
        { id: 3, name: 'ส่วนลด 15 บาท สำหรับเบเกอรี่', pointsRequired: 15, stock: 80 }
    ],
    salesHistory: [],
    pointTransactions: [
        { id: 1, memberId: 1, title: 'สะสมแต้มจากการซื้อสินค้า', type: 'EARN', points: 45, time: 'วันนี้ 09:15' },
        { id: 2, memberId: 2, title: 'สะสมแต้มจากการซื้อสินค้า', type: 'EARN', points: 120, time: 'วันนี้ 09:30' }
    ],
    vouchers: []
};

function loadStore() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultData));
        return JSON.parse(JSON.stringify(defaultData));
    }
    return JSON.parse(raw);
}

function saveStore(data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}
