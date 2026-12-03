package io.storyspace.payments;

import io.storyspace.service.SubscriptionService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.Instant;
import java.util.Locale;

@Service
public class PaymentWebhookService {
    private final PaymentWebhookProvider provider;
    private final PaymentTransactionRepository transactions;
    private final SubscriptionService subscriptions;

    public PaymentWebhookService(PaymentWebhookProvider provider,PaymentTransactionRepository transactions,
            SubscriptionService subscriptions) {
        this.provider=provider; this.transactions=transactions; this.subscriptions=subscriptions;
    }

    @Transactional
    public boolean accept(byte[] rawBody,String signature) {
        var event=provider.verifyAndParse(rawBody,signature)
                .orElseThrow(()->new IllegalArgumentException("Payment signature invalid or provider unavailable."));
        if(event==null||event.providerKey()==null||event.providerTransactionId()==null
                ||event.merchantReference()==null||event.currency()==null||event.eventStatus()==null)
            throw new IllegalArgumentException("Webhook event is incomplete.");
        String providerKey=event.providerKey().trim().toUpperCase(Locale.ROOT);
        String eventStatus=event.eventStatus().trim().toUpperCase(Locale.ROOT);
        if(!providerKey.matches("[A-Z][A-Z0-9_-]{1,39}")||event.providerTransactionId().isBlank()
                ||event.providerTransactionId().length()>200||!java.util.Set.of("PAID","FAILED","REFUNDED").contains(eventStatus))
            throw new IllegalArgumentException("Invalid provider transaction event.");
        var tx=transactions.findByMerchantReferenceForUpdate(event.merchantReference())
                .orElseThrow(()->new IllegalArgumentException("Unknown merchant reference."));
        if(!tx.getProviderKey().equals(providerKey)
                ||!tx.getProviderTransactionId().equals(event.providerTransactionId())
                ||tx.getAmountMinor()!=event.amountMinor()
                ||!tx.getCurrency().equalsIgnoreCase(event.currency())
                ||!"PLUS".equals(tx.getPlanKey())||event.amountMinor()!=29900
                ||!"BDT".equalsIgnoreCase(event.currency()))
            throw new IllegalArgumentException("Payment details do not match the pending order.");

        Instant now=Instant.now();
        switch(eventStatus) {
            case "PAID" -> {
                if(!tx.markPaid(now)) return false;
                subscriptions.activateVerifiedPayment(tx.getAccount(),tx.getPlanKey(),now);
            }
            case "FAILED" -> {
                if(!tx.markFailed(now)) return false;
            }
            case "REFUNDED" -> {
                Instant paidAt=tx.getPaidAt();
                if(!tx.markRefunded(now)) return false;
                subscriptions.revokeVerifiedRefund(tx.getAccount(),paidAt);
            }
            default -> throw new IllegalArgumentException("Unsupported payment event.");
        }
        transactions.save(tx);
        return true;
    }
}