package io.storyspace.payments;

import io.storyspace.accounts.Account;
import org.junit.jupiter.api.Test;
import java.time.Instant;
import static org.junit.jupiter.api.Assertions.*;

class PaymentTransactionStateTest {
    private PaymentTransaction pending() {
        return new PaymentTransaction("TESTPAY","provider-tx","SS-state-test",
                new Account("state@example.test","hash","State Test"),"PLUS",29900,"BDT");
    }

    @Test void paidTransactionCanBeRefundedExactlyOnceAndKeepsPaidTimestamp() {
        PaymentTransaction tx=pending();
        Instant paidAt=Instant.parse("2026-12-01T10:00:00Z");
        assertTrue(tx.markPaid(paidAt));
        assertFalse(tx.markPaid(paidAt.plusSeconds(1)));
        assertTrue(tx.markRefunded(paidAt.plusSeconds(60)));
        assertFalse(tx.markRefunded(paidAt.plusSeconds(120)));
        assertEquals("REFUNDED",tx.getStatus());
        assertEquals(paidAt,tx.getPaidAt());
    }

    @Test void failedTransactionCannotLaterBecomePaidOrRefunded() {
        PaymentTransaction tx=pending();
        Instant failedAt=Instant.now();
        assertTrue(tx.markFailed(failedAt));
        assertFalse(tx.markFailed(failedAt.plusSeconds(1)));
        assertThrows(IllegalStateException.class,()->tx.markPaid(failedAt.plusSeconds(2)));
        assertThrows(IllegalStateException.class,()->tx.markRefunded(failedAt.plusSeconds(3)));
        assertEquals("FAILED",tx.getStatus());
        assertNull(tx.getPaidAt());
    }

    @Test void pendingTransactionCannotBeRefunded() {
        PaymentTransaction tx=pending();
        assertThrows(IllegalStateException.class,()->tx.markRefunded(Instant.now()));
        assertEquals("PENDING",tx.getStatus());
    }
}
