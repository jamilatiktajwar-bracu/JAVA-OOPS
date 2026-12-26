package io.storyspace.payments;

import io.storyspace.media.EpisodeMediaDeliveryProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.context.annotation.*;
import org.springframework.scheduling.annotation.EnableScheduling;
import java.util.Locale;
import java.util.Optional;

/**
 * Payment provider selection, fail-closed by default:
 * <ul>
 *   <li>{@code app.payments.provider=none} (default) — checkout is refused
 *       with 503 and every webhook is rejected; no money moves.</li>
 *   <li>{@code sandbox} — {@link SandboxPaymentProvider}: signed checkout +
 *       HMAC-verified webhooks with no real money, for end-to-end testing
 *       before a live provider account exists. Requires a {@code >=32}-char
 *       {@code app.payments.sandbox.secret} and an https
 *       {@code app.payments.sandbox.checkout-base-url}; missing either fails
 *       startup loudly.</li>
 *   <li>Anything else fails startup instead of silently disabling payments.</li>
 * </ul>
 */
@Configuration
@EnableScheduling
public class PaymentProviderConfig {

    @Bean @ConditionalOnMissingBean(PaymentCheckoutProvider.class)
    PaymentCheckoutProvider paymentCheckoutProvider(
            @Value("${app.payments.provider:none}") String provider,
            @Value("${app.payments.sandbox.secret:}") String sandboxSecret,
            @Value("${app.payments.sandbox.checkout-base-url:}") String sandboxCheckoutBaseUrl) {
        SandboxPaymentProvider sandbox = sandboxOrNull(provider, sandboxSecret, sandboxCheckoutBaseUrl);
        // Delegate through a lambda: the sandbox class implements both
        // provider interfaces, and returning it directly here would make
        // PaymentWebhookProvider injection ambiguous.
        if (sandbox != null)
            return (account,reference,plan,amount,currency) ->
                    sandbox.createCheckout(account,reference,plan,amount,currency);
        return (account,reference,plan,amount,currency) -> Optional.empty();
    }

    @Bean @ConditionalOnMissingBean(PaymentWebhookProvider.class)
    PaymentWebhookProvider paymentWebhookProvider(
            @Value("${app.payments.provider:none}") String provider,
            @Value("${app.payments.sandbox.secret:}") String sandboxSecret,
            @Value("${app.payments.sandbox.checkout-base-url:}") String sandboxCheckoutBaseUrl) {
        SandboxPaymentProvider sandbox = sandboxOrNull(provider, sandboxSecret, sandboxCheckoutBaseUrl);
        if (sandbox != null) return sandbox;
        return (body,signature) -> Optional.empty();
    }

    private static SandboxPaymentProvider sandboxOrNull(String provider, String secret, String baseUrl) {
        return switch (provider == null ? "none" : provider.trim().toLowerCase(Locale.ROOT)) {
            case "none", "disabled" -> null;
            case "sandbox" -> new SandboxPaymentProvider(secret, baseUrl);
            default -> throw new IllegalStateException(
                    "Unsupported app.payments.provider '" + provider + "'. "
                            + "Use 'sandbox' for signed test payments or 'none' to disable payments; "
                            + "a live provider is not configured yet.");
        };
    }

    @Bean @ConditionalOnMissingBean(EpisodeMediaDeliveryProvider.class)
    EpisodeMediaDeliveryProvider disabledEpisodeDeliveryProvider() {
        return (asset,account,request) -> Optional.empty();
    }
}
