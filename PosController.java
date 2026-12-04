package com.mvc.pos.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/pos")
@CrossOrigin(origins = "*")
public class PosController {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @GetMapping("/products")
    public List<Map<String, Object>> getAllProducts() {
        String sql = "SELECT p.*, c.name AS category_name FROM products p " +
                     "LEFT JOIN categories c ON p.category_id = c.id ORDER BY p.id ASC";
        return jdbcTemplate.queryForList(sql);
    }

    // 1. ค้นหาสมาชิกด้วยเบอร์โทร (ใช้ทั้งหน้า POS และหน้า User Login)
    @GetMapping("/members/{phone}")
    public ResponseEntity<?> getMemberByPhone(@PathVariable String phone) {
        String sql = "SELECT * FROM members WHERE phone = ?";
        List<Map<String, Object>> result = jdbcTemplate.queryForList(sql, phone);
        if (result.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(result.get(0));
    }

    // 2. สมัครสมาชิกใหม่จากฝั่ง User Portal
    @PostMapping("/members/register")
    @Transactional
    public ResponseEntity<?> registerMember(@RequestBody Map<String, Object> request) {
        String fullName = (String) request.get("fullName");
        String phone = (String) request.get("phone");
        String memberCode = "MEM-" + (10000 + (int)(Math.random() * 90000));

        jdbcTemplate.update(
            "INSERT INTO members (member_code, full_name, phone, points) VALUES (?, ?, ?, 10)",
            memberCode, fullName, phone
        );
        Integer memberId = jdbcTemplate.queryForObject("SELECT LAST_INSERT_ID()", Integer.class);
        jdbcTemplate.update(
            "INSERT INTO point_transactions (member_id, type, points, status) VALUES (?, 'EARN', 10, 'APPROVED')",
            memberId
        );
        return ResponseEntity.ok(Map.of("id", memberId, "memberCode", memberCode, "points", 10));
    }

    // 3. ดูประวัติแต้มและคูปองของสมาชิกแต่ละคน
    @GetMapping("/members/{id}/history")
    public List<Map<String, Object>> getMemberPointHistory(@PathVariable int id) {
        String sql = "SELECT pt.*, r.name AS reward_name FROM point_transactions pt " +
                     "LEFT JOIN rewards r ON pt.reward_id = r.id " +
                     "WHERE pt.member_id = ? ORDER BY pt.created_at DESC";
        return jdbcTemplate.queryForList(sql, id);
    }

    // 4. บันทึกการขาย + ตัดสต็อก + เพิ่มแต้มสมาชิก (20 บาท = 1 แต้ม)
    @PostMapping("/checkout")
    @Transactional
    public ResponseEntity<?> checkout(@RequestBody Map<String, Object> request) {
        Integer memberId = request.get("memberId") != null ? ((Number) request.get("memberId")).intValue() : null;
        Integer staffId = ((Number) request.get("staffId")).intValue();
        String paymentMethod = (String) request.getOrDefault("paymentMethod", "CASH");
        List<Map<String, Object>> items = (List<Map<String, Object>>) request.get("items");

        BigDecimal totalAmount = BigDecimal.ZERO;
        for (Map<String, Object> item : items) {
            int qty = ((Number) item.get("quantity")).intValue();
            BigDecimal price = new BigDecimal(item.get("unitPrice").toString());
            totalAmount = totalAmount.add(price.multiply(BigDecimal.valueOf(qty)));
        }

        int pointsEarned = (memberId != null) ? totalAmount.intValue() / 20 : 0;
        String receiptNo = "REC-" + LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMddHHmmss"));

        jdbcTemplate.update(
            "INSERT INTO sales (receipt_no, member_id, staff_id, total_amount, points_earned, payment_method) VALUES (?, ?, ?, ?, ?, ?)",
            receiptNo, memberId, staffId, totalAmount, pointsEarned, paymentMethod
        );

        Integer saleId = jdbcTemplate.queryForObject("SELECT LAST_INSERT_ID()", Integer.class);

        for (Map<String, Object> item : items) {
            int productId = ((Number) item.get("productId")).intValue();
            int qty = ((Number) item.get("quantity")).intValue();
            BigDecimal price = new BigDecimal(item.get("unitPrice").toString());
            BigDecimal subtotal = price.multiply(BigDecimal.valueOf(qty));

            jdbcTemplate.update(
                "INSERT INTO sale_items (sale_id, product_id, quantity, unit_price, subtotal) VALUES (?, ?, ?, ?, ?)",
                saleId, productId, qty, price, subtotal
            );

            int updatedRows = jdbcTemplate.update(
                "UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?",
                qty, productId, qty
            );
            if (updatedRows == 0) {
                throw new RuntimeException("สินค้าคงเหลือไม่เพียงพอสำหรับรหัสสินค้า ID: " + productId);
            }
        }

        if (memberId != null && pointsEarned > 0) {
            jdbcTemplate.update(
                "UPDATE members SET points = points + ?, total_spent = total_spent + ? WHERE id = ?",
                pointsEarned, totalAmount, memberId
            );
            jdbcTemplate.update(
                "INSERT INTO point_transactions (member_id, sale_id, type, points, status) VALUES (?, ?, 'EARN', ?, 'APPROVED')",
                memberId, saleId, pointsEarned
            );
        }

        return ResponseEntity.ok(Map.of(
            "receiptNo", receiptNo,
            "totalAmount", totalAmount,
            "pointsEarned", pointsEarned,
            "status", "SUCCESS"
        ));
    }

    // 5. แลกของรางวัลและออกรหัสคูปอง (Voucher Code)
    @PostMapping("/redeem")
    @Transactional
    public ResponseEntity<?> redeemReward(@RequestBody Map<String, Object> request) {
        int memberId = ((Number) request.get("memberId")).intValue();
        int rewardId = ((Number) request.get("rewardId")).intValue();

        Map<String, Object> member = jdbcTemplate.queryForMap("SELECT points FROM members WHERE id = ?", memberId);
        Map<String, Object> reward = jdbcTemplate.queryForMap("SELECT points_required, stock FROM rewards WHERE id = ?", rewardId);

        int currentPoints = ((Number) member.get("points")).intValue();
        int requiredPoints = ((Number) reward.get("points_required")).intValue();
        int rewardStock = ((Number) reward.get("stock")).intValue();

        if (currentPoints < requiredPoints) {
            return ResponseEntity.badRequest().body(Map.of("error", "แต้มสะสมของสมาชิกไม่เพียงพอ"));
        }
        if (rewardStock <= 0) {
            return ResponseEntity.badRequest().body(Map.of("error", "ของรางวัลหมดสต็อก"));
        }

        String voucherCode = "VCH-" + UUID.randomUUID().toString().substring(0, 5).toUpperCase();

        jdbcTemplate.update("UPDATE members SET points = points - ? WHERE id = ?", requiredPoints, memberId);
        jdbcTemplate.update("UPDATE rewards SET stock = stock - 1 WHERE id = ?", rewardId);
        jdbcTemplate.update(
            "INSERT INTO point_transactions (member_id, reward_id, voucher_code, type, points, status) VALUES (?, ?, ?, 'REDEEM', ?, 'APPROVED')",
            memberId, rewardId, voucherCode, requiredPoints
        );

        return ResponseEntity.ok(Map.of(
            "status", "REDEEMED_SUCCESS",
            "voucherCode", voucherCode,
            "remainingPoints", currentPoints - requiredPoints
        ));
    }
}
