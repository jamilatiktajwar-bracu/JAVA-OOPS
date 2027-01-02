package io.storyspace.discovery;

import io.storyspace.video.VideoAsset;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class DiscoveryDtos {

    private DiscoveryDtos() {
    }

    /**
     * A READY + PUBLIC video on the public discovery surface. Storage keys,
     * owner identity and failure details are never exposed here.
     */
    public record PublicVideoDto(UUID id, String title, String description,
                                 String category, List<String> tags,
                                 Double durationSeconds, String accessTier,
                                 String channelHandle, String channelDisplayName,
                                 boolean hasThumbnail,
                                 Instant createdAt) {
        public static PublicVideoDto from(VideoAsset v) {
            return new PublicVideoDto(v.getId(), v.getTitle(), v.getDescription(),
                    v.getCategory().name(), v.getTagList(), v.getDurationSeconds(),
                    v.getAccessTier().name(),
                    v.getChannel() == null ? null : v.getChannel().getHandle(),
                    v.getChannel() == null ? null : v.getChannel().getDisplayName(),
                    v.hasThumbnail(),
                    v.getCreatedAt());
        }
    }

    public record VideoPageDto(List<PublicVideoDto> items, int page, int size,
                               long totalItems, int totalPages) {
    }

    public record CategoryCountDto(String category, long videoCount) {
    }

    /** A tag on READY + PUBLIC in-rights videos, with its measured count. */
    public record TagCountDto(String tag, long videoCount) {
    }
}
