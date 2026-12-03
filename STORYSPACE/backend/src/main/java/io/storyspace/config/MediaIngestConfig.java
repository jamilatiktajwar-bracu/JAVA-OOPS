package io.storyspace.config;

import io.storyspace.media.MediaIngestProvider;
import io.storyspace.media.EpisodeMediaIngestProvider;
import io.storyspace.media.EpisodeMediaIngestProvider;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import java.util.Optional;
import java.util.Map;

@Configuration
public class MediaIngestConfig {
    @Bean
    @ConditionalOnMissingBean(MediaIngestProvider.class)
    MediaIngestProvider disabledMediaIngestProvider() {
        // No upload URL or verification result is issued until a private ingest provider is configured.
        return new MediaIngestProvider() {
            @Override
            public Optional<UploadSession> createUploadSession(
                    io.storyspace.media.MediaAsset asset,
                    io.storyspace.accounts.Account administrator,
                    String fileName, String contentType, long sizeBytes,
                    jakarta.servlet.http.HttpServletRequest request) {
                return Optional.empty();
            }

            @Override
            public Optional<IngestResult> inspectIngest(
                    io.storyspace.media.MediaAsset asset,
                    io.storyspace.accounts.Account administrator,
                    jakarta.servlet.http.HttpServletRequest request) {
                return Optional.empty();
            }
        };
    }

    @Bean
    @ConditionalOnMissingBean(EpisodeMediaIngestProvider.class)
    EpisodeMediaIngestProvider disabledEpisodeMediaIngestProvider() {
        return new EpisodeMediaIngestProvider() {
            @Override
            public Optional<UploadSession> createUploadSession(
                    io.storyspace.media.EpisodeMediaAsset asset,
                    io.storyspace.accounts.Account administrator, String fileName,
                    String contentType, long sizeBytes,
                    jakarta.servlet.http.HttpServletRequest request) {
                return Optional.empty();
            }
            @Override
            public Optional<IngestResult> inspect(
                    io.storyspace.media.EpisodeMediaAsset asset,
                    io.storyspace.accounts.Account administrator,
                    jakarta.servlet.http.HttpServletRequest request) {
                return Optional.empty();
            }
        };
    }
}
