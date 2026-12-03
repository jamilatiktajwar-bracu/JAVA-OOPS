package io.storyspace.api;

import io.storyspace.payments.PaymentTransaction;
import io.storyspace.payments.PaymentTransactionRepository;
import org.junit.jupiter.api.Test;
import org.springframework.http.CacheControl;

import java.time.Instant;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class AdminPaymentReconciliationControllerTest {
    @Test
    void expiresStalePaymentsAndReturnsBoundedOldestFirstQueueWithoutCaching() {
        PaymentTransactionRepository transactions = mock(PaymentTransactionRepository.class);
        PaymentTransaction pending = payment("SS-pending", "PENDING", 29900L);
        PaymentTransaction expired = payment("SS-expired", "EXPIRED", 49900L);
        when(transactions.findTop200ByStatusInOrderByCreatedAtAsc(List.of("PENDING", "EXPIRED")))
                .thenReturn(List.of(pending, expired));

        var response = new AdminPaymentReconciliationController(transactions).queue();

        var body = response.getBody();
        assertNotNull(body);
        assertEquals(200, body.limit());
        assertEquals(2, body.items().size());
        assertEquals("SS-pending", body.items().get(0).merchantReference());
        assertEquals("SS-expired", body.items().get(1).merchantReference());
        assertEquals("PENDING", body.items().get(0).status());
        assertEquals(29900L, body.items().get(0).amountMinor());
        assertNotNull(body.checkedAt());
        assertTrue(body.instruction().contains("signature-verified provider webhook"));
        assertEquals(CacheControl.noStore().getHeaderValue(), response.getHeaders().getCacheControl());

        var order = inOrder(transactions);
        order.verify(transactions).expirePendingBefore(any(Instant.class));
        order.verify(transactions).findTop200ByStatusInOrderByCreatedAtAsc(List.of("PENDING", "EXPIRED"));
        verifyNoMoreInteractions(transactions);
    }

    private PaymentTransaction payment(String reference, String status, long amount) {
        PaymentTransaction tx = mock(PaymentTransaction.class);
        when(tx.getMerchantReference()).thenReturn(reference);
        when(tx.getProviderKey()).thenReturn("TESTPAY");
        when(tx.getProviderTransactionId()).thenReturn("provider-" + reference);
        when(tx.getPlanKey()).thenReturn("PLUS");
        when(tx.getAmountMinor()).thenReturn(amount);
        when(tx.getCurrency()).thenReturn("BDT");
        when(tx.getStatus()).thenReturn(status);
        when(tx.getCreatedAt()).thenReturn(Instant.parse("2026-12-01T10:00:00Z"));
        when(tx.getExpiresAt()).thenReturn(Instant.parse("2026-12-01T10:30:00Z"));
        return tx;
    }
}
