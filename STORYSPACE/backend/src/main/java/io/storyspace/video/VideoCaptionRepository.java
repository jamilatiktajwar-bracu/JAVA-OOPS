package io.storyspace.video;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface VideoCaptionRepository extends JpaRepository<VideoCaption, UUID> {
    List<VideoCaption> findByVideo_IdOrderByLanguageAsc(UUID videoId);
    Optional<VideoCaption> findByVideo_IdAndLanguage(UUID videoId, String language);
    long countByVideo_Id(UUID videoId);
}
