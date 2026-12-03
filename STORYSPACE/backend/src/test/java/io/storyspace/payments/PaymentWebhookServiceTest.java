package io.storyspace.payments;

import io.storyspace.accounts.Account;
import io.storyspace.service.SubscriptionService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class PaymentWebhookServiceTest {
    private PaymentWebhookProvider provider;
    private PaymentTransactionRepository transactions;
    private SubscriptionService subscriptions;
    private PaymentWebhookService service;
    private PaymentTransaction tx;
    private byte[] body="{\"event\":\"test\"}".getBytes();

    @BeforeEach void setup(){
        provider=mock(PaymentWebhookProvider.class);
        transactions=mock(PaymentTransactionRepository.class);
        subscriptions=mock(SubscriptionService.class);
        service=new PaymentWebhookService(provider,transactions,subscriptions);
        tx=new PaymentTransaction("TESTPAY","provider-tx-1","SS-reference-1",
                new Account("test@example.test","hash","Test"),"PLUS",29900,"BDT");
        when(transactions.findByMerchantReferenceForUpdate("SS-reference-1")).thenReturn(Optional.of(tx));
    }
    private PaymentWebhookProvider.VerifiedPayment event(String status,long amount){
        return new PaymentWebhookProvider.VerifiedPayment("TESTPAY","provider-tx-1","SS-reference-1",amount,"BDT",status);
    }

    @Test void duplicatePaidWebhookIsIdempotent(){
        when(provider.verifyAndParse(body,"signed")).thenReturn(Optional.of(event("PAID",29900)));
        assertTrue(service.accept(body,"signed"));
        assertFalse(service.accept(body,"signed"));
        verify(subscriptions,times(1)).activateVerifiedPayment(eq(tx.getAccount()),eq("PLUS"),any());
        verify(transactions,times(1)).save(tx);
    }
    @Test void failedPaymentCannotActivateSubscriptionOrBeReplayedIntoPaid(){
        when(provider.verifyAndParse(body,"signed")).thenReturn(Optional.of(event("FAILED",29900)));
        assertTrue(service.accept(body,"signed"));
        assertFalse(service.accept(body,"signed"));
        verifyNoInteractions(subscriptions);
        when(provider.verifyAndParse(body,"signed")).thenReturn(Optional.of(event("PAID",29900)));
        assertThrows(IllegalStateException.class,()->service.accept(body,"signed"));
        verifyNoInteractions(subscriptions);
    }
    @Test void mismatchedAmountIsRejectedBeforeAnyStateChange(){
        when(provider.verifyAndParse(body,"signed")).thenReturn(Optional.of(event("PAID",1)));
        assertThrows(IllegalArgumentException.class,()->service.accept(body,"signed"));
        assertEquals("PENDING",tx.getStatus());
        verifyNoInteractions(subscriptions);
    }
    @Test void unsignedOrUnverifiedEventsAreRejected(){
        when(provider.verifyAndParse(body,"bad")).thenReturn(Optional.empty());
        assertThrows(IllegalArgumentException.class,()->service.accept(body,"bad"));
        assertEquals("PENDING",tx.getStatus());
    }
    @Test void refundOnlyTransitionsPaidTransactionAndRevokesMatchingEntitlement(){
        when(provider.verifyAndParse(body,"signed")).thenReturn(Optional.of(event("PAID",29900)));
        assertTrue(service.accept(body,"signed"));
        when(provider.verifyAndParse(body,"signed")).thenReturn(Optional.of(event("REFUNDED",29900)));
        assertTrue(service.accept(body,"signed"));
        assertEquals("REFUNDED",tx.getStatus());
        verify(subscriptions).revokeVerifiedRefund(eq(tx.getAccount()),any());
        assertFalse(service.accept(body,"signed"));
    }
    @Test void webhookLookupUsesPessimisticRowLock(){
        try {
            var method=PaymentTransactionRepository.class.getMethod("findByMerchantReferenceForUpdate",String.class);
            assertNotNull(method.getAnnotation(org.springframework.data.jpa.repository.Lock.class));
            assertEquals(org.springframework.data.jpa.repository.LockModeType.PESSIMISTIC_WRITE,
                    method.getAnnotation(org.springframework.data.jpa.repository.Lock.class).value());
        } catch(ReflectiveOperationException ex){fail(ex);}
    }
}