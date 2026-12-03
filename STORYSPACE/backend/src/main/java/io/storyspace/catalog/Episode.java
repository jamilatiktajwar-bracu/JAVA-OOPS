package io.storyspace.catalog;

import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "catalog_episodes", uniqueConstraints = @UniqueConstraint(
        name = "uq_catalog_episode_number",
        columnNames = {"title_id", "season_number", "episode_number"}))
public class Episode {
    @Id
    @GeneratedValue
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "title_id", nullable = false)
    private Title title;

    @Column(name = "season_number", nullable = false)
    private int seasonNumber;

    @Column(name = "episode_number", nullable = false)
    private int episodeNumber;

    @Column(nullable = false, length = 160)
    private String name;

    @Column(nullable = false, length = 2500)
    private String synopsis = "";

    @Column(name = "runtime_seconds")
    private Integer runtimeSeconds;

    @Column(name = "release_date")
    private LocalDate releaseDate;

    @Column(name = "thumbnail_url", nullable = false, length = 1000)
    private String thumbnailUrl = "";

    @Column(name = "subtitles_json", nullable = false, length = 8000)
    private String subtitlesJson = "[]";

    @Column(name = "audio_tracks_json", nullable = false, length = 4000)
    private String audioTracksJson = "[]";

    @Column(nullable = false)
    private boolean published;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    protected Episode() {}

    public Episode(Title title, int seasonNumber, int episodeNumber, String name,
                   String synopsis, Integer runtimeSeconds, LocalDate releaseDate,
                   String thumbnailUrl, String subtitlesJson, String audioTracksJson,
                   boolean published) {
        this.title = title;
        update(seasonNumber, episodeNumber, name, synopsis, runtimeSeconds, releaseDate,
                thumbnailUrl, subtitlesJson, audioTracksJson, published);
    }

    public void update(int seasonNumber, int episodeNumber, String name, String synopsis,
                       Integer runtimeSeconds, LocalDate releaseDate, String thumbnailUrl,
                       String subtitlesJson, String audioTracksJson, boolean published) {
        this.seasonNumber = seasonNumber;
        this.episodeNumber = episodeNumber;
        this.name = name;
        this.synopsis = synopsis == null ? "" : synopsis;
        this.runtimeSeconds = runtimeSeconds;
        this.releaseDate = releaseDate;
        this.thumbnailUrl = thumbnailUrl == null ? "" : thumbnailUrl;
        this.subtitlesJson = subtitlesJson == null ? "[]" : subtitlesJson;
        this.audioTracksJson = audioTracksJson == null ? "[]" : audioTracksJson;
        this.published = published;
        this.updatedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public Title getTitle() { return title; }
    public int getSeasonNumber() { return seasonNumber; }
    public int getEpisodeNumber() { return episodeNumber; }
    public String getName() { return name; }
    public String getSynopsis() { return synopsis; }
    public Integer getRuntimeSeconds() { return runtimeSeconds; }
    public LocalDate getReleaseDate() { return releaseDate; }
    public String getThumbnailUrl() { return thumbnailUrl; }
    public String getSubtitlesJson() { return subtitlesJson; }
    public String getAudioTracksJson() { return audioTracksJson; }
    public boolean isPublished() { return published; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}