package io.storyspace.service;
import io.storyspace.accounts.Account;import io.storyspace.catalog.*;import io.storyspace.api.ApiDtos.TitleDto;import io.storyspace.library.*;import org.springframework.stereotype.Service;import java.util.*;
@Service public class RecommendationService {
 private final TitleRepository titles;private final LibraryRepository library;
 public RecommendationService(TitleRepository titles,LibraryRepository library){this.titles=titles;this.library=library;}
 public List<TitleDto> forUser(Account user){
  List<LibraryItem> signals=library.findByAccountId(user.getId());Set<UUID> hidden=new HashSet<>();Map<String,Double> genreAffinity=new HashMap<>();
  signals.forEach(item->{
   if("COMPLETED".equals(item.getState()))hidden.add(item.getTitle().getId());
   Integer rating=item.getUserRating();if(rating==null)return;
   double weight=rating>=4?(rating-3)*1.1:rating<=2?-(3-rating)*1.35:0;
   for(String genre:words(item.getTitle().getGenres()))genreAffinity.merge(genre,weight,Double::sum);
  });
  Set<String> genres=words(user.getFavoriteGenres()),moods=words(user.getFavoriteMoods()),langs=words(user.getPreferredLanguages());
  return titles.findByPublishedTrueOrderByNameAsc().stream().filter(t->!hidden.contains(t.getId())).sorted(Comparator.comparingDouble((Title t)->score(t,genres,moods,langs,genreAffinity)).reversed()).map(this::dto).toList();
 }
 private double score(Title t,Set<String> g,Set<String> m,Set<String> l,Map<String,Double> affinity){double s=t.getCommunityScore();for(String x:words(t.getGenres())){if(g.contains(x))s+=2.5;s+=Math.max(-3.5,Math.min(3.5,affinity.getOrDefault(x,0d)));}for(String x:words(t.getMoods()))if(m.contains(x))s+=2;for(String x:words(t.getLanguage()))if(l.contains(x))s+=1.3;if(t.isFeatured())s+=.7;if(t.isOriginal())s+=.4;return s;}
 private Set<String> words(String s){if(s==null)return Set.of();return Arrays.stream(s.toLowerCase(Locale.ROOT).split("[,|]")).map(String::trim).filter(x->!x.isBlank()).collect(java.util.stream.Collectors.toSet());}
 public TitleDto dto(Title t){return new TitleDto(t.getId(),t.getSlug(),t.getName(),t.getSynopsis(),new ArrayList<>(words(t.getGenres())),new ArrayList<>(words(t.getMoods())),t.getLanguage(),t.getReleaseYear(),t.getAgeRating(),t.getFormat(),t.getCommunityScore(),t.getPosterUrl(),t.getBackdropUrl(),t.isFeatured(),t.isOriginal());}
}