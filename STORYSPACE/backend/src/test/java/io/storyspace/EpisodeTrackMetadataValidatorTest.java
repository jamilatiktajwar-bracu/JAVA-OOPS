package io.storyspace;

import com.fasterxml.jackson.databind.ObjectMapper;
import io.storyspace.catalog.EpisodeTrackMetadataValidator;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class EpisodeTrackMetadataValidatorTest {
    private final ObjectMapper mapper=new ObjectMapper();

    @Test void acceptsHttpsSubtitleAndAudioTracks(){
        assertDoesNotThrow(()->EpisodeTrackMetadataValidator.validate(mapper,
                "[{\"language\":\"en-US\",\"label\":\"English\",\"src\":\"https://cdn.example.test/sub.vtt\",\"format\":\"vtt\",\"default\":true}]",true));
        assertDoesNotThrow(()->EpisodeTrackMetadataValidator.validate(mapper,
                "[{\"language\":\"bn\",\"label\":\"Bangla 2.0\",\"src\":\"https://cdn.example.test/audio.m3u8\",\"codec\":\"aac\",\"channels\":2}]",false));
    }

    @Test void rejectsNonArrayAndExcessiveTrackLists(){
        assertThrows(IllegalArgumentException.class,()->EpisodeTrackMetadataValidator.validate(mapper,"{}",true));
        StringBuilder json=new StringBuilder("[");
        for(int i=0;i<21;i++){if(i>0)json.append(',');json.append("{\"language\":\"en\",\"label\":\"English\",\"src\":\"https://cdn.example.test/a.vtt\"}");}
        json.append(']');
        assertThrows(IllegalArgumentException.class,()->EpisodeTrackMetadataValidator.validate(mapper,json.toString(),true));
    }

    @Test void rejectsHttpAndUnknownFields(){
        assertThrows(IllegalArgumentException.class,()->EpisodeTrackMetadataValidator.validate(mapper,
                "[{\"language\":\"en\",\"label\":\"English\",\"src\":\"http://cdn.example.test/a.vtt\"}]",true));
        assertThrows(IllegalArgumentException.class,()->EpisodeTrackMetadataValidator.validate(mapper,
                "[{\"language\":\"en\",\"label\":\"English\",\"src\":\"https://cdn.example.test/a.vtt\",\"storageKey\":\"secret\"}]",true));
    }

    @Test void rejectsMalformedLanguageAndChannelCounts(){
        assertThrows(IllegalArgumentException.class,()->EpisodeTrackMetadataValidator.validate(mapper,
                "[{\"language\":\"english language\",\"label\":\"English\",\"src\":\"https://cdn.example.test/a.vtt\"}]",true));
        assertThrows(IllegalArgumentException.class,()->EpisodeTrackMetadataValidator.validate(mapper,
                "[{\"language\":\"en\",\"label\":\"Surround\",\"src\":\"https://cdn.example.test/a.m3u8\",\"channels\":32}]",false));
    }
}