package io.storyspace.payments;

import java.util.Optional;

/** Verify the provider signature before normalizing PAID, FAILED or REFUNDED events. */
public interface PaymentWebhookProvider {
    Optional<VerifiedPayment> verifyAndParse(byte[] rawBody,String signatureHeader);
    record VerifiedPayment(String providerKey,String providerTransactionId,String merchantReference,
            long amountMinor,String currency,String eventStatus) {}
}