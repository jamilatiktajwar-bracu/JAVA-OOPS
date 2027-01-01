package io.storyspace.service;

import io.storyspace.accounts.Account;
import io.storyspace.storage.ObjectStorage;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.util.List;

@Service
public class AccountDeletionService {
    private final JdbcTemplate jdbc;
    private final PasswordEncoder passwords;
    private final ObjectStorage storage;

    public AccountDeletionService(JdbcTemplate jdbc, PasswordEncoder passwords,
                                  ObjectStorage storage) {
        this.jdbc=jdbc;this.passwords=passwords;this.storage=storage;
    }

    @Transactional
    public void delete(Account account, String password) {
        if(password==null||!passwords.matches(password,account.getPasswordHash()))
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Password confirmation failed.");

        var id=account.getId();
        // Remove authored-review dependants and reports submitted by this member before the parent rows.
        jdbc.update("DELETE FROM community_review_reports WHERE review_id IN (SELECT id FROM community_reviews WHERE account_id = ?)",id);
        jdbc.update("DELETE FROM community_review_reports WHERE reporter_id = ?",id);
        jdbc.update("DELETE FROM review_helpful_votes WHERE account_id = ?",id);
        jdbc.update("DELETE FROM review_helpful_votes WHERE review_id IN (SELECT id FROM community_reviews WHERE account_id = ?)",id);
        jdbc.update("DELETE FROM community_reviews WHERE account_id = ?",id);
        jdbc.update("DELETE FROM social_follows WHERE follower_id = ? OR following_id = ?",id,id);
        jdbc.update("DELETE FROM user_library WHERE account_id = ?",id);
        jdbc.update("DELETE FROM subscriptions WHERE account_id = ?",id);
        // Engagement: own playlists/reactions/comments/reports, plus other
        // people's engagement on this account's videos (before video rows go).
        jdbc.update("DELETE FROM playlist_items WHERE playlist_id IN (SELECT id FROM playlists WHERE owner_id = ?) OR video_asset_id IN (SELECT id FROM video_assets WHERE owner_id = ?)",id,id);
        jdbc.update("DELETE FROM playlists WHERE owner_id = ?",id);
        jdbc.update("DELETE FROM video_comment_reports WHERE reporter_id = ? OR comment_id IN (SELECT id FROM video_comments WHERE author_id = ? OR video_asset_id IN (SELECT id FROM video_assets WHERE owner_id = ?))",id,id,id);
        // Replies under comments being deleted go first (parent FK), with
        // any reports filed against those replies.
        jdbc.update("DELETE FROM video_comment_reports WHERE comment_id IN (SELECT id FROM video_comments WHERE parent_comment_id IN (SELECT id FROM video_comments WHERE author_id = ? OR video_asset_id IN (SELECT id FROM video_assets WHERE owner_id = ?)))",id,id);
        jdbc.update("DELETE FROM video_comments WHERE parent_comment_id IN (SELECT id FROM video_comments WHERE author_id = ? OR video_asset_id IN (SELECT id FROM video_assets WHERE owner_id = ?))",id,id);
        jdbc.update("DELETE FROM video_comments WHERE author_id = ? OR video_asset_id IN (SELECT id FROM video_assets WHERE owner_id = ?)",id,id);
        jdbc.update("DELETE FROM video_reactions WHERE account_id = ? OR video_asset_id IN (SELECT id FROM video_assets WHERE owner_id = ?)",id,id);
        // Refresh tokens and owned video assets reference the account directly.
        jdbc.update("DELETE FROM refresh_tokens WHERE account_id = ?",id);
        jdbc.update("DELETE FROM account_action_tokens WHERE account_id = ?",id);
        jdbc.update("DELETE FROM video_view_events WHERE viewer_id = ? OR video_asset_id IN (SELECT id FROM video_assets WHERE owner_id = ?)",id,id);
        jdbc.update("DELETE FROM episode_progress WHERE account_id = ?",id);
        jdbc.update("DELETE FROM playback_qoe_events WHERE account_id = ?",id);
        jdbc.update("DELETE FROM playback_progress WHERE account_id = ?",id);
        jdbc.update("DELETE FROM playback_progress WHERE video_asset_id IN (SELECT id FROM video_assets WHERE owner_id = ?)",id);
        jdbc.update("DELETE FROM transcode_jobs WHERE video_asset_id IN (SELECT id FROM video_assets WHERE owner_id = ?)",id);
        jdbc.update("DELETE FROM upload_parts WHERE session_id IN (SELECT id FROM upload_sessions WHERE owner_id = ?)",id);
        jdbc.update("DELETE FROM upload_sessions WHERE owner_id = ?",id);
        // Caption object keys are collected before their rows go; the
        // stored bytes are removed after commit with the avatar below.
        List<String> captionKeys = jdbc.queryForList(
                "SELECT object_key FROM video_captions WHERE video_asset_id IN (SELECT id FROM video_assets WHERE owner_id = ?)",
                String.class, id);
        jdbc.update("DELETE FROM video_captions WHERE video_asset_id IN (SELECT id FROM video_assets WHERE owner_id = ?)",id);
        jdbc.update("DELETE FROM video_renditions WHERE video_asset_id IN (SELECT id FROM video_assets WHERE owner_id = ?)",id);
        jdbc.update("DELETE FROM video_assets WHERE owner_id = ?",id);
        // Creator channel + subscriptions (own channel's subscribers and own subscriptions).
        // The avatar object is deleted after commit so a rollback never
        // strands a live channel without its image.
        List<String> avatarKeys = new java.util.ArrayList<>(jdbc.queryForList(
                "SELECT avatar_object_key FROM channels WHERE owner_id = ? AND avatar_object_key IS NOT NULL",
                String.class, id));
        jdbc.update("DELETE FROM channel_subscriptions WHERE subscriber_id = ? OR channel_id IN (SELECT id FROM channels WHERE owner_id = ?)",id,id);
        jdbc.update("DELETE FROM channels WHERE owner_id = ?",id);
        avatarKeys.addAll(captionKeys);
        if (!avatarKeys.isEmpty()
                && TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(
                    new TransactionSynchronization() {
                        @Override
                        public void afterCommit() {
                            for (String key : avatarKeys) {
                                try {
                                    storage.delete(key);
                                } catch (IOException | RuntimeException ignored) {
                                    // Orphaned object over failing deletion.
                                }
                            }
                        }
                    });
        }

        // Keep the append-only moderation history while detaching the deleted moderator identity.
        jdbc.update("UPDATE moderation_events SET moderator_id = NULL WHERE moderator_id = ?",id);
        // account_notifications uses ON DELETE CASCADE so private inbox entries are removed with the account.
        jdbc.update("DELETE FROM accounts WHERE id = ?",id);
    }
}
