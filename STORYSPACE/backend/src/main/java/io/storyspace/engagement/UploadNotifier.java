package io.storyspace.engagement;

import io.storyspace.channels.ChannelSubscriptionRepository;
import io.storyspace.notifications.NotificationService;
import io.storyspace.video.VideoAsset;
import io.storyspace.video.VideoAssetRepository;
import io.storyspace.video.VideoStatus;
import io.storyspace.video.VideoVisibility;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

/**
 * One-time "new upload" notifications to channel subscribers. Fires the
 * first moment a video is READY + PUBLIC on a channel — whether that is the
 * transcode finishing, the owner publishing, or assigning the channel —
 * and never again (stamped on the asset), so toggling visibility cannot
 * spam subscribers.
 */
@Service
public class UploadNotifier {

    private final VideoAssetRepository videos;
    private final ChannelSubscriptionRepository subscriptions;
    private final NotificationService notifications;

    public UploadNotifier(VideoAssetRepository videos,
                          ChannelSubscriptionRepository subscriptions,
                          NotificationService notifications) {
        this.videos = videos;
        this.subscriptions = subscriptions;
        this.notifications = notifications;
    }

    @Transactional
    public void maybeNotifySubscribers(UUID videoId) {
        videos.findById(videoId).ifPresent(this::maybeNotifySubscribers);
    }

    @Transactional
    public void maybeNotifySubscribers(VideoAsset video) {
        if (video.getUploadNotifiedAt() != null
                || video.getStatus() != VideoStatus.READY
                || video.getVisibility() != VideoVisibility.PUBLIC
                || video.getChannel() == null) {
            return;
        }
        video.markUploadNotified();
        videos.save(video);
        String channelName = video.getChannel().getDisplayName();
        subscriptions.findByChannel_Id(video.getChannel().getId()).forEach(sub ->
                notifications.create(sub.getSubscriber(), "NEW_UPLOAD",
                        "New video from " + channelName,
                        channelName + " published \"" + video.getTitle() + "\".",
                        "VIDEO", video.getId()));
    }
}
