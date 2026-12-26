package io.storyspace.video;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class VideoDtos {

    private VideoDtos() {
    }

    public record CreateVideoRequest(
            @NotBlank @Size(max = 160) String title,
            @Size(max = 2500) String description) {
    }

    /** Owner/admin playback access: FREE or PLUS tier plus optional rights window. */
    public record UpdateAccessRequest(
            @jakarta.validation.constraints.NotNull AccessTier accessTier,
            Instant rightsStart,
            Instant rightsEnd) {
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
    public record VideoDto(UUID id, UUID ownerId, String title, String description, String status,
                           boolean playable, String contentType, Long sizeBytes, String originalSha256,
                           Double durationSeconds, String failureReason, String accessTier,
                           Instant rightsStart, Instant rightsEnd,
                           Instant createdAt, Instant updatedAt,
                           List<RenditionDto> renditions) {
        static VideoDto from(VideoAsset v, List<VideoRendition> renditions) {
            return new VideoDto(v.getId(), v.getOwner().getId(), v.getTitle(), v.getDescription(),
                    v.getStatus().name(), v.isPlayable(), v.getContentType(), v.getSizeBytes(),
                    v.getOriginalSha256(), v.getDurationSeconds(), v.getFailureReason(),
                    v.getAccessTier().name(), v.getRightsStart(), v.getRightsEnd(),
                    v.getCreatedAt(), v.getUpdatedAt(),
                    renditions.stream().map(RenditionDto::from).toList());
        }
    }
}
