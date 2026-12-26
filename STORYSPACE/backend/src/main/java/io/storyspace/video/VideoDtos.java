package io.storyspace.video;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class VideoDtos {

    private VideoDtos() {
    }

    /**
     * Create a video, optionally straight onto the creator's own channel
     * (channelId) and with explicit visibility (default PRIVATE).
     */
    public record CreateVideoRequest(
            @NotBlank @Size(max = 160) String title,
            @Size(max = 2500) String description,
            UUID channelId,
            VideoVisibility visibility,
            @Size(max = 40) String category,
            @Size(max = 10) List<@Size(max = 30) String> tags) {
    }

    /** Creator metadata edit: title, description, category and tags. */
    public record UpdateMetadataRequest(
            @NotBlank @Size(max = 160) String title,
            @Size(max = 2500) String description,
            @Size(max = 40) String category,
            @Size(max = 10) List<@Size(max = 30) String> tags) {
    }

    /** Owner/admin playback access: FREE or PLUS tier plus optional rights window. */
    public record UpdateAccessRequest(
            @jakarta.validation.constraints.NotNull AccessTier accessTier,
            Instant rightsStart,
            Instant rightsEnd,
            VideoVisibility visibility) {
    }

    /** Assign/unassign a video to the owner's channel; null channelId unassigns. */
    public record AssignChannelRequest(UUID channelId) {
    }

    public record RenditionDto(UUID id, String qualityLabel, int width, int height,
                               int bitrateKbps, String status) {
        static RenditionDto from(VideoRendition r) {
            return new RenditionDto(r.getId(), r.getQualityLabel(), r.getWidth(), r.getHeight(),
                    r.getBitrateKbps(), r.getStatus().name());
        }
    }

    /**
     * Owner/admin view of a video. Storage object keys are deliberately not
     * exposed; playback will go through signed URLs in a later increment.
     */
    public record VideoDto(UUID id, UUID ownerId, UUID channelId, String visibility,
                           String title, String description, String category,
                           List<String> tags, String status,
                           boolean playable, String contentType, Long sizeBytes, String originalSha256,
                           Double durationSeconds, String failureReason, String accessTier,
                           Instant rightsStart, Instant rightsEnd,
                           Instant createdAt, Instant updatedAt,
                           List<RenditionDto> renditions) {
        static VideoDto from(VideoAsset v, List<VideoRendition> renditions) {
            return new VideoDto(v.getId(), v.getOwner().getId(),
                    v.getChannel() == null ? null : v.getChannel().getId(),
                    v.getVisibility().name(),
                    v.getTitle(), v.getDescription(), v.getCategory().name(),
                    v.getTagList(),
                    v.getStatus().name(), v.isPlayable(), v.getContentType(), v.getSizeBytes(),
                    v.getOriginalSha256(), v.getDurationSeconds(), v.getFailureReason(),
                    v.getAccessTier().name(), v.getRightsStart(), v.getRightsEnd(),
                    v.getCreatedAt(), v.getUpdatedAt(),
                    renditions.stream().map(RenditionDto::from).toList());
        }
    }
}
