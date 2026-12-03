package io.storyspace.api;

import io.storyspace.catalog.*;
import io.storyspace.service.*;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/media")
public class MediaAccessController {
 private final CurrentAccount current;
 private final TitleRepository titles;
 private final SubscriptionService subscriptions;

 public MediaAccessController(CurrentAccount c,TitleRepository t,SubscriptionService s){
  current=c;titles=t;subscriptions=s;
 }

 private HttpHeaders privateMediaHeaders(){
  HttpHeaders headers=new HttpHeaders();
  headers.setCacheControl("no-store, no-cache, must-revalidate");
  headers.setPragma("no-cache");
  headers.setContentType(MediaType.APPLICATION_JSON);
  return headers;
 }

 @GetMapping("/{titleId}/preview")
 public ResponseEntity<Map<String,Object>> preview(@PathVariable UUID titleId){
  current.require();
  Title title=titles.findById(titleId)
   .filter(Title::isPublished)
   .orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Title not found."));
  Map<String,Object> body=Map.of(
   "titleId",title.getId(),
   "title",title.getName(),
   "previewUrl","https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
   "contentType","video/mp4",
   "previewOnly",true,
   "sourceType","CC0_SAMPLE",
   "notice","Creative Commons sample footage only. This is not the title's actual video."
  );
  return new ResponseEntity<>(body,privateMediaHeaders(),HttpStatus.OK);
 }

 @GetMapping("/{titleId}/playback")
 public ResponseEntity<Map<String,Object>> playback(@PathVariable UUID titleId){
  var account=current.require();
  Title title=titles.findById(titleId)
   .filter(Title::isPublished)
   .orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Title not found."));

  if(!subscriptions.hasPaidAccess(account)){
   return new ResponseEntity<>(Map.of(
    "titleId",title.getId(),
    "status","ACCESS_DENIED",
    "code","SUBSCRIPTION_REQUIRED",
    "message","An active playback entitlement is required."
   ),privateMediaHeaders(),HttpStatus.FORBIDDEN);
  }

  // Intentionally fail closed until a verified, licensed media asset is attached to this title.
  return new ResponseEntity<>(Map.of(
   "titleId",title.getId(),
   "status","NOT_AVAILABLE",
   "code","LICENSED_MEDIA_NOT_CONFIGURED",
   "message","Licensed media is not connected for this title. No playback URL was issued."
  ),privateMediaHeaders(),HttpStatus.SERVICE_UNAVAILABLE);
 }
}
