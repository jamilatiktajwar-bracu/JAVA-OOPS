package io.storyspace.payments;

import java.util.Optional;

/** Verify raw webhook bytes/signature and map provider payload to a normalized paid event. */
public interface PaymentWebhookProvider {
    Optional<VerifiedPayment> verifyAndParse(byte[] rawBody, String signatureHeader);
    record VerifiedPayment(String providerKey,String providerTransactionId,String merchantReference,
            long amountMinor,String currency,boolean paid) {}
}