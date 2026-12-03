package io.storyspace.payments;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import java.time.Instant;

@Component
public class PaymentExpiryScheduler {
    private final PaymentTransactionRepository transactions;
    public PaymentExpiryScheduler(PaymentTransactionRepository transactions) {
        this.transactions=transactions;
    }
    @Scheduled(fixedDelayString = "${storyspace.payments.expiry-sweep-ms:60000}")
    @Transactional
    public void expireStaleCheckouts() {
        transactions.expirePendingBefore(Instant.now());
    }
}
