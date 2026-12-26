package io.storyspace.engagement;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface VideoCommentRepository extends JpaRepository<VideoComment, UUID> {
    List<VideoComment> findByVideo_IdAndStatusOrderByCreatedAtDesc(
            UUID videoId, VideoComment.Status status);
    long countByVideo_IdAndStatus(UUID videoId, VideoComment.Status status);
}
