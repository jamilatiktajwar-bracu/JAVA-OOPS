package io.storyspace.channels;

import io.storyspace.accounts.Account;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import java.time.Instant;
import java.util.UUID;

/** One account subscribed to one channel; unique per (channel, subscriber). */
@Entity
@Table(name = "channel_subscriptions",
        uniqueConstraints = @UniqueConstraint(columnNames = {"channel_id", "subscriber_id"}))
public class ChannelSubscription {

    @Id
    @GeneratedValue
    private UUID id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "channel_id", nullable = false)
    private Channel channel;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "subscriber_id", nullable = false)
    private Account subscriber;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    protected ChannelSubscription() {
    }

    public ChannelSubscription(Channel channel, Account subscriber) {
        this.channel = channel;
        this.subscriber = subscriber;
    }

    public UUID getId() { return id; }
    public Channel getChannel() { return channel; }
    public Account getSubscriber() { return subscriber; }
    public Instant getCreatedAt() { return createdAt; }
}
