package io.storyspace;

import io.storyspace.accounts.Account;
import io.storyspace.subscriptions.Subscription;
import org.junit.jupiter.api.Test;
import java.time.Instant;
import static org.junit.jupiter.api.Assertions.*;

class SubscriptionLifecycleTest {
    private final Account account=new Account("member@example.test","hash","Member");

    @Test void cancellationKeepsPaidAccessUntilEndAndRenewalClearsCancellation(){
        Instant now=Instant.now();
        Subscription subscription=new Subscription(account,"PLUS",now.plusSeconds(86400));
        subscription.cancel();
        assertEquals("ACTIVE",subscription.getStatus());
        assertTrue(subscription.isCancelAtPeriodEnd());
        assertNotNull(subscription.getCancelledAt());
        Instant paymentAt=Instant.now();
        subscription.renew(Instant.now(),paymentAt);
        assertFalse(subscription.isCancelAtPeriodEnd());
        assertNull(subscription.getCancelledAt());
        assertEquals(paymentAt,subscription.getLastPaymentAt());
        assertTrue(subscription.getEndsAt().isAfter(now.plusSeconds(86400)));
    }

    @Test void refundRevokesOnlyCurrentSubscription(){
        Subscription subscription=new Subscription(account,"PLUS",Instant.now().plusSeconds(86400));
        Instant paymentAt=Instant.now();
        subscription.recordPayment(paymentAt);
        assertEquals(paymentAt,subscription.getLastPaymentAt());
        subscription.revokeForRefund();
        assertEquals("CANCELLED",subscription.getStatus());
        assertFalse(subscription.isCancelAtPeriodEnd());
    }
}