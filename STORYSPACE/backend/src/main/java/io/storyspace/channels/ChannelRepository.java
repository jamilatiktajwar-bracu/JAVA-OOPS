package io.storyspace.channels;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface ChannelRepository extends JpaRepository<Channel, UUID> {
    Optional<Channel> findByHandleIgnoreCase(String handle);
    Optional<Channel> findByOwner_Id(UUID ownerId);
    boolean existsByHandleIgnoreCase(String handle);
}
