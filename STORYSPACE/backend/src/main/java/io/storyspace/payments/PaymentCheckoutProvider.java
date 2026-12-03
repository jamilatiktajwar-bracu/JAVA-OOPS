package io.storyspace.payments;

import io.storyspace.accounts.Account;
import java.util.Optional;

/** Creates a provider-hosted checkout; no client-supplied payment status is trusted. */
public interface PaymentCheckoutProvider {
    Optional<CheckoutSession> createCheckout(Account account,String merchantReference,String planKey,long amountMinor,String currency);
    record CheckoutSession(String providerKey,String providerTransactionId,String merchantReference,
            String checkoutUrl) {}
}