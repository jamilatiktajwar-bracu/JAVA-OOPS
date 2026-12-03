package io.storyspace.service;
import io.storyspace.accounts.Account;import io.storyspace.subscriptions.*;import org.springframework.stereotype.Service;import org.springframework.transaction.annotation.Transactional;import java.time.Instant;import java.time.temporal.ChronoUnit;import java.util.List;import java.util.Map;
@Service public class SubscriptionService {
 private final SubscriptionRepository repo;public SubscriptionService(SubscriptionRepository r){repo=r;}
 public List<Map<String,Object>> plans(){return List.of(Map.of("id","FREE","name","Free Orbit","price",0,"currency","BDT","period","month","features",List.of("Explore catalog","Personalized discovery","Preview content")),Map.of("id","PLUS","name","Plus Journey","price",299,"currency","BDT","period","month","features",List.of("Full catalog access (when licensed)","HD playback (when available)","Multiple profiles (planned)")));}
 public Map<String,Object> current(Account a){var active=repo.findFirstByAccountIdAndStatusOrderByStartedAtDesc(a.getId(),"ACTIVE");if(active.isPresent()){Subscription s=active.get();Map<String,Object> result=new java.util.HashMap<>();result.put("plan",s.getPlanKey());result.put("status",s.getStatus());result.put("startedAt",s.getStartedAt().toString());result.put("endsAt",s.getEndsAt()==null?"":s.getEndsAt().toString());result.put("cancelAtPeriodEnd",s.isCancelAtPeriodEnd());result.put("demo",true);return result;}return Map.of("plan","FREE","status","ACTIVE","demo",true);}
 @Transactional public Map<String,Object> activate(Account a,String key){String plan=key==null?"FREE":key.trim().toUpperCase();if(!List.of("FREE","PLUS").contains(plan))throw new IllegalArgumentException("Unknown plan.");if("PLUS".equals(plan))throw new IllegalStateException("Paid plans can only be activated after a verified payment-provider webhook.");
  repo.findFirstByAccountIdAndStatusOrderByStartedAtDesc(a.getId(),"ACTIVE").ifPresent(Subscription::cancel);
  Instant end=plan.equals("FREE")?null:Instant.now().plus(30,ChronoUnit.DAYS);repo.save(new Subscription(a,plan,end));return current(a);}
 @Transactional public Map<String,Object> cancel(Account a){var s=repo.findFirstByAccountIdAndStatusOrderByStartedAtDesc(a.getId(),"ACTIVE").orElseThrow(()->new IllegalArgumentException("No active subscription found."));s.cancel();repo.save(s);return Map.of("plan",s.getPlanKey(),"status",s.getStatus(),"cancelAtPeriodEnd",s.isCancelAtPeriodEnd(),"endsAt",s.getEndsAt()==null?"":s.getEndsAt().toString(),"cancelledAt",s.getCancelledAt().toString(),"demo",true);}
 @Transactional public Map<String,Object> activateVerifiedPayment(Account a,String plan) {
  if (!"PLUS".equals(plan)) throw new IllegalArgumentException("Unsupported paid plan.");
  repo.findFirstByAccountIdAndStatusOrderByStartedAtDesc(a.getId(),"ACTIVE").ifPresent(Subscription::cancel);
  repo.save(new Subscription(a,"PLUS",Instant.now().plus(30,ChronoUnit.DAYS)));
  return current(a);
 }
 public boolean hasPaidAccess(Account a){return repo.findFirstByAccountIdAndStatusOrderByStartedAtDesc(a.getId(),"ACTIVE").filter(s->s.getPlanKey().equals("PLUS")&&s.getEndsAt()!=null&&s.getEndsAt().isAfter(Instant.now())).isPresent();}
}