package io.storyspace.engagement;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface VideoReactionRepository extends JpaRepository<VideoReaction, UUID> {
    Optional<VideoReaction> findByVideo_IdAndAccount_Id(UUID videoId, UUID accountId);
    long countByVideo_IdAndReaction(UUID videoId, VideoReaction.Kind reaction);
    void deleteByVideo_IdAndAccount_Id(UUID videoId, UUID accountId);
}
