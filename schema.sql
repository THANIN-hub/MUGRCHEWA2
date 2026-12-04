CREATE DATABASE IF NOT EXISTS muck_archeewa_pos CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE muck_archeewa_pos;

-- 1. ตารางหมวดหมู่สินค้า
CREATE TABLE categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. ตารางสินค้า
CREATE TABLE products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    sku VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(150) NOT NULL,
    category_id INT,
    price DECIMAL(10, 2) NOT NULL,
    stock INT NOT NULL DEFAULT 0,
    min_stock INT NOT NULL DEFAULT 5,
    image_url TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
);

-- 3. ตารางสมาชิก (รองรับระบบ User Portal เช็กแต้ม/แลกของรางวัล)
CREATE TABLE members (
    id INT AUTO_INCREMENT PRIMARY KEY,
    member_code VARCHAR(30) UNIQUE NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    phone VARCHAR(20) UNIQUE NOT NULL,
    points INT NOT NULL DEFAULT 0,
    total_spent DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. ตารางพนักงาน / ผู้ใช้งานระบบ
CREATE TABLE staff (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    role ENUM('ADMIN', 'CASHIER') DEFAULT 'CASHIER'
);

-- 5. ตารางการขาย (หัวบิล)
CREATE TABLE sales (
    id INT AUTO_INCREMENT PRIMARY KEY,
    receipt_no VARCHAR(50) UNIQUE NOT NULL,
    member_id INT NULL,
    staff_id INT NOT NULL,
    total_amount DECIMAL(10, 2) NOT NULL,
    points_earned INT NOT NULL DEFAULT 0,
    payment_method ENUM('CASH', 'PROMPTPAY') DEFAULT 'CASH',
    status ENUM('COMPLETED', 'CANCELLED') DEFAULT 'COMPLETED',
    sale_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE SET NULL,
    FOREIGN KEY (staff_id) REFERENCES staff(id)
);

-- 6. ตารางรายละเอียดรายการขาย
CREATE TABLE sale_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    sale_id INT NOT NULL,
    product_id INT NOT NULL,
    quantity INT NOT NULL,
    unit_price DECIMAL(10, 2) NOT NULL,
    subtotal DECIMAL(10, 2) NOT NULL,
    FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id)
);

-- 7. ตารางของรางวัล
CREATE TABLE rewards (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    points_required INT NOT NULL,
    stock INT NOT NULL DEFAULT 0,
    image_url TEXT
);

-- 8. ตารางประวัติแต้มและการแลกของรางวัล (รองรับคูปอง/รหัสรับสิทธิ์ของ User)
CREATE TABLE point_transactions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    member_id INT NOT NULL,
    reward_id INT NULL,
    sale_id INT NULL,
    voucher_code VARCHAR(30) NULL,
    type ENUM('EARN', 'REDEEM') NOT NULL,
    points INT NOT NULL,
    status ENUM('APPROVED', 'PENDING', 'USED', 'REJECTED') DEFAULT 'APPROVED',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE,
    FOREIGN KEY (reward_id) REFERENCES rewards(id) ON DELETE SET NULL,
    FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE SET NULL
);

-- ข้อมูลตัวอย่างเริ่มต้น (Seed Data)
INSERT INTO categories (name, description) VALUES 
('เครื่องดื่ม', 'กาแฟ ชา โกโก้ และน้ำผลไม้'),
('เบเกอรี่', 'ขนมปัง เค้ก ครัวซองต์ ฝีมือนักศึกษา'),
('สินค้าที่ระลึก', 'แก้วมัคอาชีวะ เสื้อ และของที่ระลึกวิทยาลัย');

INSERT INTO products (sku, name, category_id, price, stock, min_stock) VALUES 
('MVC-001', 'อเมริกาโน่เย็น (มัคอาชีวะ)', 1, 45.00, 50, 10),
('MVC-002', 'ชาไทยโบราณสูตรวิทยาลัย', 1, 40.00, 40, 10),
('MVC-003', 'ครัวซองต์เนยสด', 2, 55.00, 8, 10),
('MVC-004', 'แก้วเซรามิก ตรา ม.อ.ค.', 3, 150.00, 25, 5);

INSERT INTO members (member_code, full_name, phone, points, total_spent) VALUES 
('MEM-69001', 'นางสาวสมหญิง รักเรียน', '0812345678', 45, 900.00),
('MEM-69002', 'นายสมชาย ใจดี', '0898765432', 120, 2400.00);

INSERT INTO staff (username, password_hash, full_name, role) VALUES 
('admin', 'hashed_password_here', 'อ.วิชัย บริหารร้าน', 'ADMIN');

INSERT INTO rewards (name, points_required, stock) VALUES 
('ฟรี! เครื่องดื่มเย็น 1 แก้ว', 20, 100),
('กระเป๋าผ้าลดโลกร้อน มัคอาชีวะ', 50, 30),
('ส่วนลด 15 บาท สำหรับเบเกอรี่', 15, 80);
