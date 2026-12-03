package io.storyspace.api;

import io.storyspace.payments.PaymentTransactionRepository;
import io.storyspace.service.CurrentAccount;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import java.time.Instant;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/payments")
public class PaymentHistoryController {
    private final CurrentAccount current;
    private final PaymentTransactionRepository transactions;
    public PaymentHistoryController(CurrentAccount current,PaymentTransactionRepository transactions) {
        this.current=current;this.transactions=transactions;
    }
    @GetMapping("/history")
    @Transactional
    public ResponseEntity<List<Map<String,Object>>> history() {
        var account=current.require();
        transactions.expirePendingBefore(Instant.now());
        var result=transactions.findAllByAccount_IdOrderByCreatedAtDesc(account.getId()).stream()
                .map(tx -> Map.<String,Object>of(
                        "merchantReference",tx.getMerchantReference(),
                        "plan",tx.getPlanKey(),
                        "amountMinor",tx.getAmountMinor(),
                        "currency",tx.getCurrency(),
                        "status",tx.getStatus(),
                        "createdAt",tx.getCreatedAt().toString(),
                        "expiresAt",tx.getExpiresAt().toString(),
                        "paidAt",tx.getPaidAt()==null?"":tx.getPaidAt().toString()))
                .toList();
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(result);
    }
}