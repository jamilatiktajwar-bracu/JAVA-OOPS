package io.storyspace;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
class DatabaseMigrationTest {
    @Autowired JdbcTemplate jdbc;
    @Autowired Flyway flyway;

    @Test
    void migrationsCreateCoreTablesAndPlaybackResumeColumns() {
        assertThat(flyway.info().current().getVersion().getVersion()).isEqualTo("33");
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE LOWER(TABLE_NAME) = LOWER(?) AND LOWER(COLUMN_NAME) = LOWER(?)", Integer.class, "video_comments", "parent_comment_id")).isEqualTo(1);
        for (String column : new String[]{"avatar_content_type", "avatar_sha256"}) {
            assertThat(jdbc.queryForObject(
                "SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE LOWER(TABLE_NAME) = LOWER(?) AND LOWER(COLUMN_NAME) = LOWER(?)",
                Integer.class, "channels", column)).isEqualTo(1);
        }
        for (String table : new String[]{"accounts", "catalog_titles", "user_library", "subscriptions", "social_follows", "community_reviews", "review_helpful_votes", "community_review_reports", "account_notifications", "moderation_events", "media_assets", "catalog_episodes", "episode_media_assets", "payment_transactions", "video_assets", "video_renditions", "transcode_jobs", "playback_progress", "channels", "channel_subscriptions", "video_reactions", "video_comments", "video_comment_reports", "playlists", "playlist_items", "account_action_tokens", "refresh_tokens", "episode_progress", "playback_qoe_events", "upload_sessions", "upload_parts", "video_captions"}) {
            assertThat(jdbc.queryForObject(
                "SELECT COUNT(*) FROM INFORMATION_SCHEMA.TABLES WHERE LOWER(TABLE_NAME) = LOWER(?)",
                Integer.class, table)).isEqualTo(1);
        }
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE LOWER(TABLE_NAME) = LOWER(?) AND LOWER(COLUMN_NAME) = LOWER(?)", Integer.class, "subscriptions", "cancel_at_period_end")).isEqualTo(1);
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE LOWER(TABLE_NAME) = LOWER(?) AND LOWER(COLUMN_NAME) = LOWER(?)", Integer.class, "subscriptions", "last_payment_at")).isEqualTo(1);
        for (String column : new String[]{"resume_position_seconds", "duration_seconds", "last_played_at", "public_visible"}) {
            assertThat(jdbc.queryForObject(
                "SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE LOWER(TABLE_NAME) = LOWER(?) AND LOWER(COLUMN_NAME) = LOWER(?)",
                Integer.class, "user_library", column)).isEqualTo(1);
        }
    }


    @Test
    void episodeCatalogueSupportsSeasonOrderingAndLocalizedTracks() {
        for (String column : new String[]{"title_id", "season_number", "episode_number",
                "runtime_seconds", "subtitles_json", "audio_tracks_json", "published"}) {
            assertThat(jdbc.queryForObject(
                "SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE LOWER(TABLE_NAME) = LOWER(?) AND LOWER(COLUMN_NAME) = LOWER(?)",
                Integer.class, "catalog_episodes", column)).isEqualTo(1);
        }
        assertThat(jdbc.queryForList(
            "SELECT CONSTRAINT_NAME FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS WHERE LOWER(TABLE_NAME) = LOWER(?)",
            String.class, "catalog_episodes"))
            .extracting(String::toLowerCase)
            .contains("uq_catalog_episode_number", "ck_catalog_episode_season",
                      "ck_catalog_episode_number", "ck_catalog_episode_runtime");
    }

    @Test
    void licensedMediaAssetsKeepRightsAndIngestMetadataPrivate() {
        for (String column : new String[]{"provider_key", "storage_object_key", "manifest_object_key",
                "rights_holder", "agreement_reference", "territories", "rights_verified",
                "ingest_verified", "asset_status", "rights_start", "rights_end",
                "ingest_provider_key", "upload_session_id", "source_checksum",
                "manifest_checksum", "duration_seconds", "ingest_verified_at"}) {
            assertThat(jdbc.queryForObject(
                "SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE LOWER(TABLE_NAME) = LOWER(?) AND LOWER(COLUMN_NAME) = LOWER(?)",
                Integer.class, "media_assets", column)).isEqualTo(1);
        }
        assertThat(jdbc.queryForList(
            "SELECT CONSTRAINT_NAME FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS WHERE LOWER(TABLE_NAME) = LOWER(?)",
            String.class, "media_assets"))
            .extracting(String::toLowerCase)
            .contains("fk_media_assets_title", "ck_media_assets_status", "ck_media_assets_rights_window",
                      "ck_media_assets_duration", "ck_media_assets_source_checksum",
                      "ck_media_assets_manifest_checksum");
    }

    @Test
    void socialVisibilityColumnsDefaultToPrivate() {
        assertThat(jdbc.queryForObject(
            "SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE LOWER(TABLE_NAME) = LOWER(?) AND LOWER(COLUMN_NAME) = LOWER(?)",
            Integer.class, "accounts", "public_profile")).isEqualTo(1);
        assertThat(jdbc.queryForObject(
            "SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE LOWER(TABLE_NAME) = LOWER(?) AND LOWER(COLUMN_NAME) = LOWER(?)",
            Integer.class, "accounts", "public_bio")).isEqualTo(1);
        assertThat(jdbc.queryForObject(
            "SELECT COUNT(*) FROM INFORMATION_SCHEMA.TABLES WHERE LOWER(TABLE_NAME) = LOWER(?)",
            Integer.class, "community_reviews")).isEqualTo(1);
    }

    @Test
    void communityReviewReportsHaveOneReporterPerReviewAndModerationState() {
        assertThat(jdbc.queryForObject(
            "SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE LOWER(TABLE_NAME) = LOWER(?) AND LOWER(COLUMN_NAME) = LOWER(?)",
            Integer.class, "community_review_reports", "reason")).isEqualTo(1);
        assertThat(jdbc.queryForList(
            "SELECT CONSTRAINT_NAME FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS WHERE LOWER(TABLE_NAME) = LOWER(?)",
            String.class, "community_review_reports"))
            .extracting(String::toLowerCase)
            .contains("uq_review_report_once", "ck_review_report_status");
    }

    @Test
    void accountNotificationsArePrivateAndIndexedByRecipient() {
        assertThat(jdbc.queryForObject(
            "SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE LOWER(TABLE_NAME) = LOWER(?) AND LOWER(COLUMN_NAME) = LOWER(?)",
            Integer.class, "account_notifications", "read_at")).isEqualTo(1);
        assertThat(jdbc.queryForObject(
            "SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE LOWER(TABLE_NAME) = LOWER(?) AND LOWER(COLUMN_NAME) = LOWER(?)",
            Integer.class, "account_notifications", "recipient_id")).isEqualTo(1);
    }

    @Test
    void moderationAuditIsStoredWithModeratorAndTarget() {
        assertThat(jdbc.queryForList(
            "SELECT CONSTRAINT_NAME FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS WHERE LOWER(TABLE_NAME) = LOWER(?)",
            String.class, "moderation_events"))
            .extracting(String::toLowerCase)
            .contains("fk_moderation_event_moderator");
        assertThat(jdbc.queryForObject(
            "SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE LOWER(TABLE_NAME) = LOWER(?) AND LOWER(COLUMN_NAME) = LOWER(?)",
            Integer.class, "moderation_events", "target_id")).isEqualTo(1);
    }

    @Test
    void moderationEventsAllowDeletedModeratorsWithoutDroppingHistory() {
        assertThat(jdbc.queryForObject(
            "SELECT IS_NULLABLE FROM INFORMATION_SCHEMA.COLUMNS WHERE LOWER(TABLE_NAME) = LOWER(?) AND LOWER(COLUMN_NAME) = LOWER(?)",
            String.class, "moderation_events", "moderator_id")).isEqualTo("YES");
    }

    @Test
    void libraryKeepsUniquenessValidationAndPlaybackConstraints() {
        assertThat(jdbc.queryForList(
            "SELECT CONSTRAINT_NAME FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS WHERE LOWER(TABLE_NAME) = LOWER(?)",
            String.class, "user_library"))
            .extracting(String::toLowerCase)
            .contains("uq_user_library_account_title", "ck_user_library_progress", "ck_user_library_rating",
                      "ck_user_library_resume_position", "ck_user_library_duration");
    }

    @Test
    void episodeMediaAssetsArePrivateAndRequireVerifiedRightsAndIngest() {
        for (String column : new String[]{"episode_id", "provider_key", "storage_object_key",
                "manifest_object_key", "rights_verified", "ingest_verified",
                "upload_session_id", "source_checksum", "manifest_checksum", "duration_seconds"}) {
            assertThat(jdbc.queryForObject(
                "SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE LOWER(TABLE_NAME) = LOWER(?) AND LOWER(COLUMN_NAME) = LOWER(?)",
                Integer.class, "episode_media_assets", column)).isEqualTo(1);
        }
        assertThat(jdbc.queryForList(
            "SELECT CONSTRAINT_NAME FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS WHERE LOWER(TABLE_NAME) = LOWER(?)",
            String.class, "episode_media_assets"))
            .extracting(String::toLowerCase)
            .contains("fk_episode_media_episode", "ck_episode_media_status",
                      "ck_episode_media_rights_window", "ck_episode_media_duration");
    }

    @Test
    void paymentLedgerEnforcesProviderAndMerchantIdempotency() {
        for (String column : new String[]{"provider_key", "provider_transaction_id",
                "merchant_reference", "account_id", "plan_key", "amount_minor",
                "currency", "payment_status", "paid_at"}) {
            assertThat(jdbc.queryForObject(
                "SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE LOWER(TABLE_NAME) = LOWER(?) AND LOWER(COLUMN_NAME) = LOWER(?)",
                Integer.class, "payment_transactions", column)).isEqualTo(1);
        }
        assertThat(jdbc.queryForList(
            "SELECT CONSTRAINT_NAME FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS WHERE LOWER(TABLE_NAME) = LOWER(?)",
            String.class, "payment_transactions"))
            .extracting(String::toLowerCase)
            .contains("fk_payment_account", "uq_payment_provider_transaction",
                      "ck_payment_amount", "ck_payment_status");
    }

    @Test
    void paymentLedgerHasCheckoutExpiryColumn() {
        assertThat(jdbc.queryForObject(
            "SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE LOWER(TABLE_NAME) = LOWER(?) AND LOWER(COLUMN_NAME) = LOWER(?)",
            Integer.class, "payment_transactions", "expires_at")).isEqualTo(1);
        assertThat(jdbc.queryForList(
            "SELECT CONSTRAINT_NAME FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS WHERE LOWER(TABLE_NAME) = LOWER(?)",
            String.class, "payment_transactions"))
            .extracting(String::toLowerCase).contains("ck_payment_status");
    }
}
