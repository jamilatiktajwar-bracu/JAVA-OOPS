package io.storyspace.catalog;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.net.URI;
import java.util.Set;

/** Strict metadata-only validation; URLs must be HTTPS and are never treated as playback grants. */
public final class EpisodeTrackMetadataValidator {
    private static final Set<String> SUBTITLE_FIELDS=Set.of("language","label","src","format","default");
    private static final Set<String> AUDIO_FIELDS=Set.of("language","label","src","codec","channels","default");
    private EpisodeTrackMetadataValidator() {}

    public static void validate(ObjectMapper mapper,String json,boolean subtitles) {
        if(json==null||json.isBlank()) return;
        try {
            JsonNode root=mapper.readTree(json);
            if(root==null||!root.isArray()||root.size()>20) throw new IllegalArgumentException("Track metadata must be an array with at most 20 entries.");
            Set<String> allowed=subtitles?SUBTITLE_FIELDS:AUDIO_FIELDS;
            for(JsonNode track:root) {
                if(!track.isObject()) throw new IllegalArgumentException("Each track must be an object.");
                track.fieldNames().forEachRemaining(key->{if(!allowed.contains(key))throw new IllegalArgumentException("Unsupported track field: "+key);});
                String language=text(track,"language",12);
                if(!language.matches("[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*")) throw new IllegalArgumentException("Track language must be a valid BCP-47 style tag.");
                text(track,"label",80);
                String src=text(track,"src",1000);
                URI uri=URI.create(src);
                if(!"https".equalsIgnoreCase(uri.getScheme())||uri.getHost()==null||uri.getUserInfo()!=null)
                    throw new IllegalArgumentException("Track source must be an HTTPS URL.");
                String format=subtitles?"format":"codec";
                if(track.has(format)) text(track,format,24);
                if(!subtitles&&track.has("channels")) {
                    if(!track.get("channels").canConvertToInt()||track.get("channels").asInt()<1||track.get("channels").asInt()>16)
                        throw new IllegalArgumentException("Audio channel count must be between 1 and 16.");
                }
                if(track.has("default")&&!track.get("default").isBoolean())
                    throw new IllegalArgumentException("Track default flag must be boolean.");
            }
        } catch(IllegalArgumentException ex) { throw ex; }
        catch(Exception ex) { throw new IllegalArgumentException("Track metadata contains invalid JSON.",ex); }
    }
    private static String text(JsonNode node,String key,int max) {
        JsonNode value=node.get(key);
        if(value==null||!value.isTextual()||value.asText().isBlank()||value.asText().length()>max)
            throw new IllegalArgumentException("Track field '"+key+"' is required and must be at most "+max+" characters.");
        return value.asText().trim();
    }
}