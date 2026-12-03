package io.storyspace.api;

import io.storyspace.payments.PaymentTransactionRepository;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.List;

@RestController
@RequestMapping("/api/admin/payments")
@PreAuthorize("hasRole('ADMIN')")
public class AdminPaymentReconciliationController {
    private final PaymentTransactionRepository transactions;

    public AdminPaymentReconciliationController(PaymentTransactionRepository transactions) {
        this.transactions = transactions;
    }

    public record ReconciliationItem(
            String merchantReference,
            String provider,
            String providerTransactionId,
            String plan,
            long amountMinor,
            String currency,
            String status,
            Instant createdAt,
            Instant expiresAt
    ) {}

    public record ReconciliationQueue(
            Instant checkedAt,
            int limit,
            String instruction,
            List<ReconciliationItem> items
    ) {}

    @GetMapping("/reconciliation")
    @Transactional
    public ResponseEntity<ReconciliationQueue> queue() {
        Instant now = Instant.now();
        transactions.expirePendingBefore(now);
        List<ReconciliationItem> items = transactions
                .findTop200ByStatusInOrderByCreatedAtAsc(List.of("PENDING", "EXPIRED"))
                .stream()
                .map(tx -> new ReconciliationItem(
                        tx.getMerchantReference(),
                        tx.getProviderKey(),
                        tx.getProviderTransactionId(),
                        tx.getPlanKey(),
                        tx.getAmountMinor(),
                        tx.getCurrency(),
                        tx.getStatus(),
                        tx.getCreatedAt(),
                        tx.getExpiresAt()))
                .toList();

        ReconciliationQueue response = new ReconciliationQueue(
                now,
                200,
                "Compare each reference and amount with the payment provider dashboard. Do not grant access manually; only a signature-verified provider webhook can settle a payment.",
                items);
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(response);
    }
}
