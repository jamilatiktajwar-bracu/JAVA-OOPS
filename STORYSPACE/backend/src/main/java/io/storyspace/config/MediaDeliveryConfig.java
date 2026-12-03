package io.storyspace.config;

import io.storyspace.media.MediaDeliveryProvider;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import java.util.Optional;

@Configuration
public class MediaDeliveryConfig {
    @Bean
    @ConditionalOnMissingBean(MediaDeliveryProvider.class)
    MediaDeliveryProvider disabledMediaDeliveryProvider() {
        // Fail closed until a real storage/CDN/DRM adapter is installed.
        return (asset, account, request) -> Optional.empty();
    }
}
