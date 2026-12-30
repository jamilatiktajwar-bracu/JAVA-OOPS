package io.storyspace.share;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.storyspace.channels.Channel;
import io.storyspace.channels.ChannelRepository;
import io.storyspace.video.VideoAsset;
import io.storyspace.video.VideoAssetRepository;
import io.storyspace.video.VideoStatus;
import io.storyspace.video.VideoVisibility;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.net.URI;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

/**
 * SEO / share cards (roadmap #21): server-rendered Open Graph + Twitter
 * card pages for public videos and creator channels, plus a dynamic
 * sitemap and robots.txt. Only READY + PUBLIC + in-rights videos ever get
 * a card or a sitemap entry — private, processing and out-of-rights
 * videos 404 exactly like discovery, so a share link can never leak a
 * title the public surface would not show. Storage keys, owner identity
 * and stream tokens are never rendered.
 *
 * Absolute canonical/OG URLs need the deployment's real origin, taken
 * only from {@code app.public-base-url} (PUBLIC_BASE_URL) — never from
 * the request Host header, which a caller can spoof. Until Jamil sets it
 * (hosting/domain are his accounts), cards carry a relative canonical
 * and omit og:url rather than inventing an origin.
 */
@Service
public class ShareCardService {

    static final int MAX_SITEMAP_VIDEOS = 1000;
    static final int MAX_SITEMAP_CHANNELS = 1000;
    private static final int MAX_DESCRIPTION = 200;

    private final VideoAssetRepository videos;
    private final ChannelRepository channels;
    private final ObjectMapper mapper;
    private final String publicBaseUrl;

    public ShareCardService(VideoAssetRepository videos,
                            ChannelRepository channels,
                            ObjectMapper mapper,
                            @Value("${app.public-base-url:}") String publicBaseUrl) {
        this.videos = videos;
        this.channels = channels;
        this.mapper = mapper;
        this.publicBaseUrl = normalizeBaseUrl(publicBaseUrl);
    }

    @Transactional(readOnly = true)
    public String videoCard(UUID id) {
        VideoAsset v = videos.findById(id)
                .filter(a -> a.getStatus() == VideoStatus.READY
                        && a.getVisibility() == VideoVisibility.PUBLIC
                        && a.withinRightsWindow(Instant.now()))
                .orElseThrow(() -> notFound("Video not found."));
        String channel = v.getChannel() == null ? null
                : v.getChannel().getDisplayName();
        String description = describe(v.getDescription(),
                channel == null ? "Watch on StorySpace."
                        : "Watch " + channel + " on StorySpace.");
        String path = "/share/videos/" + v.getId();

        Map<String, Object> jsonLd = new LinkedHashMap<>();
        jsonLd.put("@context", "https://schema.org");
        jsonLd.put("@type", "VideoObject");
        jsonLd.put("name", v.getTitle());
        jsonLd.put("description", description);
        jsonLd.put("uploadDate", v.getCreatedAt().toString());
        if (v.getDurationSeconds() != null && v.getDurationSeconds() > 0) {
            jsonLd.put("duration", isoDuration(v.getDurationSeconds()));
        }
        if (!v.getTagList().isEmpty()) jsonLd.put("keywords", v.getTagList());
        if (channel != null) {
            jsonLd.put("author", Map.of("@type", "Person", "name", channel));
        }
        if (!publicBaseUrl.isEmpty()) jsonLd.put("url", publicBaseUrl + path);

        StringBuilder head = new StringBuilder();
        head.append(meta("video:duration",
                v.getDurationSeconds() == null ? null
                        : String.valueOf(Math.round(v.getDurationSeconds()))));
        if (!v.getTagList().isEmpty()) {
            head.append("<meta name=\"keywords\" content=\"")
                    .append(esc(String.join(", ", v.getTagList()))).append("\">\n");
        }
        String channelLine = channel == null ? ""
                : "<p>By " + esc(channel)
                + (v.getChannel() == null ? ""
                        : " · @" + esc(v.getChannel().getHandle())) + "</p>\n";
        return page(v.getTitle(), description, "video.other", path,
                head.toString(), jsonLd,
                "<h1>" + esc(v.getTitle()) + "</h1>\n" + channelLine
                        + "<p>" + esc(description) + "</p>\n");
    }

    @Transactional(readOnly = true)
    public String channelCard(String rawHandle) {
        String handle = rawHandle == null ? ""
                : rawHandle.trim().toLowerCase(Locale.ROOT);
        Channel c = channels.findByHandleIgnoreCase(handle)
                .orElseThrow(() -> notFound("Channel not found."));
        String title = c.getDisplayName() + " (@" + c.getHandle() + ")";
        String description = describe(c.getBio(),
                "Watch " + c.getDisplayName() + " on StorySpace.");
        String path = "/share/channels/" + c.getHandle();

        Map<String, Object> jsonLd = new LinkedHashMap<>();
        jsonLd.put("@context", "https://schema.org");
        jsonLd.put("@type", "ProfilePage");
        jsonLd.put("name", title);
        jsonLd.put("description", description);
        jsonLd.put("dateCreated", c.getCreatedAt().toString());
        if (!publicBaseUrl.isEmpty()) jsonLd.put("url", publicBaseUrl + path);

        return page(title, description, "profile", path, "", jsonLd,
                "<h1>" + esc(c.getDisplayName()) + "</h1>\n"
                        + "<p>@" + esc(c.getHandle()) + "</p>\n"
                        + "<p>" + esc(description) + "</p>\n");
    }

    @Transactional(readOnly = true)
    public String sitemap() {
        Instant now = Instant.now();
        StringBuilder xml = new StringBuilder(
                "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n"
                        + "<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n");
        appendUrl(xml, "/", null);
        List<VideoAsset> publicVideos = videos
                .findByStatusAndVisibilityOrderByCreatedAtDesc(
                        VideoStatus.READY, VideoVisibility.PUBLIC).stream()
                .filter(v -> v.withinRightsWindow(now))
                .limit(MAX_SITEMAP_VIDEOS).toList();
        for (VideoAsset v : publicVideos) {
            appendUrl(xml, "/share/videos/" + v.getId(), v.getUpdatedAt());
        }
        channels.findAll().stream()
                .sorted((a, b) -> a.getHandle().compareTo(b.getHandle()))
                .limit(MAX_SITEMAP_CHANNELS)
                .forEach(c -> appendUrl(xml, "/share/channels/" + c.getHandle(),
                        c.getUpdatedAt()));
        return xml.append("</urlset>\n").toString();
    }

    public String robots() {
        StringBuilder txt = new StringBuilder(
                "User-agent: *\nAllow: /\nDisallow: /api/\n");
        if (!publicBaseUrl.isEmpty()) {
            txt.append("Sitemap: ").append(publicBaseUrl).append("/sitemap.xml\n");
        }
        return txt.toString();
    }

    private void appendUrl(StringBuilder xml, String path, Instant lastMod) {
        xml.append("<url><loc>").append(esc(publicBaseUrl + path)).append("</loc>");
        if (lastMod != null) {
            xml.append("<lastmod>")
                    .append(lastMod.atZone(ZoneOffset.UTC).toLocalDate())
                    .append("</lastmod>");
        }
        xml.append("</url>\n");
    }

    private String page(String title, String description, String ogType,
                        String path, String extraHead,
                        Map<String, Object> jsonLd, String body) {
        String fullTitle = title + " | StorySpace";
        String canonical = publicBaseUrl + path;
        StringBuilder html = new StringBuilder();
        html.append("<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n")
                .append("<meta charset=\"utf-8\">\n")
                .append("<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n")
                .append("<title>").append(esc(fullTitle)).append("</title>\n")
                .append("<meta name=\"description\" content=\"")
                .append(esc(description)).append("\">\n")
                .append("<link rel=\"canonical\" href=\"")
                .append(esc(canonical)).append("\">\n")
                .append("<meta property=\"og:site_name\" content=\"StorySpace\">\n")
                .append("<meta property=\"og:type\" content=\"")
                .append(esc(ogType)).append("\">\n")
                .append("<meta property=\"og:title\" content=\"")
                .append(esc(fullTitle)).append("\">\n")
                .append("<meta property=\"og:description\" content=\"")
                .append(esc(description)).append("\">\n");
        if (!publicBaseUrl.isEmpty()) {
            html.append("<meta property=\"og:url\" content=\"")
                    .append(esc(canonical)).append("\">\n");
        }
        html.append("<meta name=\"twitter:card\" content=\"summary\">\n")
                .append("<meta name=\"twitter:title\" content=\"")
                .append(esc(fullTitle)).append("\">\n")
                .append("<meta name=\"twitter:description\" content=\"")
                .append(esc(description)).append("\">\n")
                .append(extraHead)
                .append("<script type=\"application/ld+json\">")
                .append(json(jsonLd)).append("</script>\n")
                .append("</head>\n<body>\n")
                .append(body)
                .append("<p><a href=\"/\">Open StorySpace</a></p>\n")
                .append("</body>\n</html>\n");
        return html.toString();
    }

    private String meta(String property, String content) {
        if (content == null || content.isBlank()) return "";
        return "<meta property=\"" + esc(property) + "\" content=\""
                + esc(content) + "\">\n";
    }

    private String json(Map<String, Object> value) {
        try {
            // Neutralize </script> and friends inside creator text.
            return mapper.writeValueAsString(value)
                    .replace("<", "\\u003c")
                    .replace(">", "\\u003e")
                    .replace("&", "\\u0026");
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("share card JSON-LD failed", e);
        }
    }

    /** One-line, length-capped card description; never invents content. */
    static String describe(String raw, String fallback) {
        String text = raw == null ? "" : raw.replaceAll("\\s+", " ").trim();
        if (text.isEmpty()) return fallback;
        if (text.length() <= MAX_DESCRIPTION) return text;
        String cut = text.substring(0, MAX_DESCRIPTION - 1);
        int space = cut.lastIndexOf(' ');
        if (space > MAX_DESCRIPTION / 2) cut = cut.substring(0, space);
        return cut.trim() + "…";
    }

    static String isoDuration(double seconds) {
        long total = Math.round(seconds);
        long h = total / 3600;
        long m = (total % 3600) / 60;
        long s = total % 60;
        StringBuilder out = new StringBuilder("PT");
        if (h > 0) out.append(h).append('H');
        if (m > 0) out.append(m).append('M');
        if (s > 0 || (h == 0 && m == 0)) out.append(s).append('S');
        return out.toString();
    }

    static String esc(String raw) {
        if (raw == null) return "";
        return raw.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&#39;");
    }

    /**
     * Empty = no public origin configured yet (relative canonicals).
     * A configured value must be a clean http(s) origin; anything else
     * fails startup instead of emitting poisoned canonical URLs.
     */
    static String normalizeBaseUrl(String raw) {
        if (raw == null || raw.isBlank()) return "";
        String value = raw.trim();
        URI uri;
        try {
            uri = URI.create(value);
        } catch (IllegalArgumentException e) {
            throw new IllegalStateException(
                    "app.public-base-url is not a valid URL.", e);
        }
        String scheme = uri.getScheme() == null ? ""
                : uri.getScheme().toLowerCase(Locale.ROOT);
        if ((!scheme.equals("https") && !scheme.equals("http"))
                || uri.getHost() == null
                || uri.getUserInfo() != null
                || uri.getQuery() != null
                || uri.getFragment() != null) {
            throw new IllegalStateException(
                    "app.public-base-url must be an http(s) origin without user info, query or fragment.");
        }
        while (value.endsWith("/")) value = value.substring(0, value.length() - 1);
        return value;
    }

    private ResponseStatusException notFound(String message) {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, message);
    }
}
