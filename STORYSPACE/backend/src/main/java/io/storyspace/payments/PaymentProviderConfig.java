package io.storyspace.payments;

import io.storyspace.media.EpisodeMediaDeliveryProvider;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.context.annotation.*;
import org.springframework.scheduling.annotation.EnableScheduling;
import java.util.Optional;

@Configuration
@EnableScheduling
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