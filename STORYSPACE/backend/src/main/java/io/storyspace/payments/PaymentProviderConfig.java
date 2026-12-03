package io.storyspace.payments;

import io.storyspace.media.EpisodeMediaDeliveryProvider;
import io.storyspace.media.MediaDeliveryProvider;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import java.util.Optional;

@Configuration
public class PaymentProviderConfig {
    @Bean @ConditionalOnMissingBean(PaymentCheckoutProvider.class)
    PaymentCheckoutProvider disabledPaymentCheckoutProvider() {
        return (account,reference,plan,amount,currency) -> Optional.empty();
    }
    @Bean @ConditionalOnMissingBean(PaymentWebhookProvider.class)
    PaymentWebhookProvider disabledPaymentWebhookProvider() {
        return (body,signature) -> Optional.empty();
    }
    @Bean @ConditionalOnMissingBean(EpisodeMediaDeliveryProvider.class)
    EpisodeMediaDeliveryProvider disabledEpisodeDeliveryProvider() {
        return (asset,account,request) -> Optional.empty();
    }
}