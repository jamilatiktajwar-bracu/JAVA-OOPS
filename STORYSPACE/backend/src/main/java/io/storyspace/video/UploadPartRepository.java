package io.storyspace.video;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface UploadPartRepository extends JpaRepository<UploadPart, UUID> {

    List<UploadPart> findBySessionIdOrderByPartNumberAsc(UUID sessionId);

    Optional<UploadPart> findBySessionIdAndPartNumber(UUID sessionId, int partNumber);
}
