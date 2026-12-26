package io.storyspace.api;

import io.storyspace.payments.PaymentTransactionRepository;
import io.storyspace.payments.PaymentWebhookProvider;
import io.storyspace.payments.PaymentWebhookService;
import io.storyspace.payments.SandboxPaymentProvider;
import io.storyspace.service.CurrentAccount;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;
import java.util.Set;

/**
 * Sandbox-only checkout completion: stands in for the provider-hosted page
 * redirecting back with a signed callback. Exists only when
 * {@code app.payments.provider=sandbox} (404 otherwise), requires auth, and
 * only ever settles the caller's own transaction — through the exact same
 * signed-webhook path a live provider would use, so idempotency, amount
 * checks and subscription activation are the production code paths.
 */
@RestController
@RequestMapping("/api/payments/sandbox")
public class SandboxPaymentController {
    private final CurrentAccount current;
    private final PaymentWebhookProvider webhookProvider;
    private final PaymentTransactionRepository transactions;
    private final PaymentWebhookService webhooks;

    public SandboxPaymentController(CurrentAccount current, PaymentWebhookProvider webhookProvider,
            PaymentTransactionRepository transactions, PaymentWebhookService webhooks) {
        this.current = current;
        this.webhookProvider = webhookProvider;
        this.transactions = transactions;
        this.webhooks = webhooks;
    }

    public record SimulateRequest(@NotBlank String merchantReference, @NotBlank String status) {
    }

    @PostMapping("/simulate")
    public ResponseEntity<Map<String, Object>> simulate(@RequestBody SimulateRequest input) {
        if (!(webhookProvider instanceof SandboxPaymentProvider provider))
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Sandbox payments are not enabled.");
        if (input == null || input.merchantReference() == null || input.status() == null
                || !Set.of("PAID", "FAILED", "REFUNDED").contains(input.status().trim().toUpperCase()))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "status must be PAID, FAILED or REFUNDED.");
        var account = current.require();
        var tx = transactions.findByMerchantReference(input.merchantReference().trim())
                .filter(t -> t.getAccount().getId().equals(account.getId()))
                .filter(t -> SandboxPaymentProvider.PROVIDER_KEY.equals(t.getProviderKey()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "No sandbox transaction with that reference."));
        var signed = provider.signEvent(tx.getProviderTransactionId(), tx.getMerchantReference(),
                tx.getAmountMinor(), tx.getCurrency(), input.status().trim().toUpperCase());
        boolean applied;
        try {
            applied = webhooks.accept(signed.rawBody(), signed.signatureHeader());
        } catch (IllegalStateException ex) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Payment event conflicts with transaction state.");
        }
        var settled = transactions.findByMerchantReference(tx.getMerchantReference()).orElseThrow();
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(Map.of(
                "merchantReference", settled.getMerchantReference(),
                "status", settled.getStatus(),
                "applied", applied));
    }
}
