package io.storyspace.payments;

import io.storyspace.accounts.AccountRepository;
import io.storyspace.service.SubscriptionService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.Instant;
import java.util.Locale;

@Service
public class PaymentWebhookService {
    private final PaymentWebhookProvider provider;
    private final PaymentTransactionRepository transactions;
    private final AccountRepository accounts;
    private final SubscriptionService subscriptions;

    public PaymentWebhookService(PaymentWebhookProvider provider, PaymentTransactionRepository transactions,
            AccountRepository accounts, SubscriptionService subscriptions) {
        this.provider=provider;this.transactions=transactions;this.accounts=accounts;this.subscriptions=subscriptions;
    }

    @Transactional
    public boolean accept(byte[] rawBody,String signature) {
        var event=provider.verifyAndParse(rawBody,signature)
                .orElseThrow(()->new IllegalArgumentException("Payment signature invalid or provider unavailable."));
        if(!event.paid()||event.providerKey()==null||event.providerTransactionId()==null
                ||event.merchantReference()==null) throw new IllegalArgumentException("Webhook is not a verified paid event.");
        String providerKey=event.providerKey().trim().toUpperCase(Locale.ROOT);
        if(!providerKey.matches("[A-Z][A-Z0-9_-]{1,39}")||event.providerTransactionId().isBlank()
                ||event.providerTransactionId().length()>200) throw new IllegalArgumentException("Invalid provider transaction.");
        var tx=transactions.findByMerchantReference(event.merchantReference())
                .orElseThrow(()->new IllegalArgumentException("Unknown merchant reference."));
        if(!tx.getProviderKey().equals(providerKey)
                ||!tx.getProviderTransactionId().equals(event.providerTransactionId())
                ||tx.getAmountMinor()!=event.amountMinor()
                ||!tx.getCurrency().equalsIgnoreCase(event.currency())
                ||!"PLUS".equals(tx.getPlanKey())||event.amountMinor()!=29900
                ||!"BDT".equalsIgnoreCase(event.currency()))
            throw new IllegalArgumentException("Payment details do not match the pending order.");
        if("PAID".equals(tx.getStatus())) return false;
        if(!tx.markPaid(Instant.now())) return false;
        subscriptions.activateVerifiedPayment(tx.getAccount(),tx.getPlanKey());
        transactions.save(tx);
        return true;
    }
}