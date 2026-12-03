package io.storyspace.payments;

import io.storyspace.accounts.Account;
import io.storyspace.accounts.AccountRepository;
import io.storyspace.service.SubscriptionService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@SpringBootTest(properties={
    "spring.datasource.url=jdbc:h2:mem:webhook-concurrency;DB_CLOSE_DELAY=-1;LOCK_TIMEOUT=10000",
    "app.security.token-secret=test-secret-key-which-is-at-least-32-chars-long"
})
class PaymentWebhookConcurrencyIntegrationTest {
    @Autowired PaymentWebhookService webhookService;
    @Autowired PaymentTransactionRepository transactions;
    @Autowired AccountRepository accounts;

    @MockitoBean PaymentWebhookProvider provider;
    @MockitoBean SubscriptionService subscriptions;

    private ExecutorService executor;

    @AfterEach void shutdownExecutor() {
        if(executor!=null) executor.shutdownNow();
    }

    @Test void simultaneousPaidWebhooksGrantEntitlementOnlyOnce() throws Exception {
        String suffix=UUID.randomUUID().toString();
        Account account=accounts.saveAndFlush(new Account("race-"+suffix+"@example.test","hash","Race Test"));
        String reference="SS-race-"+suffix;
        PaymentTransaction tx=transactions.saveAndFlush(new PaymentTransaction(
                "TESTPAY","provider-race-"+suffix,reference,account,"PLUS",29900,"BDT"));

        CountDownLatch bothProviderVerifications=new CountDownLatch(2);
        var event=new PaymentWebhookProvider.VerifiedPayment(
                "TESTPAY","provider-race-"+suffix,reference,29900,"BDT","PAID");
        when(provider.verifyAndParse(any(byte[].class),eq("signed"))).thenAnswer(invocation -> {
            bothProviderVerifications.countDown();
            if(!bothProviderVerifications.await(5,TimeUnit.SECONDS))
                throw new IllegalStateException("Concurrent webhook requests did not overlap.");
            return Optional.of(event);
        });

        byte[] body="{\"event\":\"paid\"}".getBytes(java.nio.charset.StandardCharsets.UTF_8);
        executor=Executors.newFixedThreadPool(2);
        var first=executor.submit(()->webhookService.accept(body,"signed"));
        var second=executor.submit(()->webhookService.accept(body,"signed"));

        boolean firstApplied=first.get(10,TimeUnit.SECONDS);
        boolean secondApplied=second.get(10,TimeUnit.SECONDS);

        assertNotEquals(firstApplied,secondApplied,
                "Exactly one concurrent request must perform the payment transition.");
        PaymentTransaction persisted=transactions.findByMerchantReference(reference).orElseThrow();
        assertEquals("PAID",persisted.getStatus());
        assertNotNull(persisted.getPaidAt());
        verify(subscriptions,times(1)).activateVerifiedPayment(any(Account.class),eq("PLUS"),any());
    }
}
