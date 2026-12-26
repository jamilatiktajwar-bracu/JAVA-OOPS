package io.storyspace.channels;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface ChannelSubscriptionRepository extends JpaRepository<ChannelSubscription, UUID> {
    long countByChannel_Id(UUID channelId);
    boolean existsByChannel_IdAndSubscriber_Id(UUID channelId, UUID subscriberId);
    void deleteByChannel_IdAndSubscriber_Id(UUID channelId, UUID subscriberId);
}
