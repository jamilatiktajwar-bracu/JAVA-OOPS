package io.storyspace.service;

import io.storyspace.accounts.Account;
import io.storyspace.subscriptions.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;

@Service
public class SubscriptionService {
    private final SubscriptionRepository repo;
    public SubscriptionService(SubscriptionRepository repo){this.repo=repo;}

    public List<Map<String,Object>> plans(){
        return List.of(
            Map.of("id","FREE","name","Free Orbit","price",0,"currency","BDT","period","month","features",List.of("Explore catalog","Personalized discovery","Preview content")),
            Map.of("id","PLUS","name","Plus Journey","price",299,"currency","BDT","period","month","features",List.of("Full catalog access (when licensed)","HD playback (when available)","Multiple profiles (planned)"))
        );
    }
    public Map<String,Object> current(Account account){
        var active=repo.findFirstByAccountIdAndStatusOrderByStartedAtDesc(account.getId(),"ACTIVE");
        if(active.isPresent()){
            Subscription s=active.get();
            if(s.getEndsAt()==null||s.getEndsAt().isAfter(Instant.now())){
                Map<String,Object> result=new java.util.HashMap<>();
                result.put("plan",s.getPlanKey()); result.put("status",s.getStatus());
                result.put("startedAt",s.getStartedAt().toString());
                result.put("endsAt",s.getEndsAt()==null?"":s.getEndsAt().toString());
                result.put("cancelAtPeriodEnd",s.isCancelAtPeriodEnd()); result.put("demo",true);
                return result;
            }
        }
        return Map.of("plan","FREE","status","ACTIVE","demo",true);
    }
    @Transactional
    public Map<String,Object> activate(Account account,String key){
        String plan=key==null?"FREE":key.trim().toUpperCase();
        if(!List.of("FREE","PLUS").contains(plan)) throw new IllegalArgumentException("Unknown plan.");
        if("PLUS".equals(plan)) throw new IllegalStateException("Paid plans can only be activated after a verified payment-provider webhook.");
        var active=repo.findFirstByAccountIdAndStatusOrderByStartedAtDesc(account.getId(),"ACTIVE");
        if(active.isPresent()&&"PLUS".equals(active.get().getPlanKey())) {
            active.get().cancel(); repo.save(active.get()); return current(account);
        }
        active.ifPresent(Subscription::cancel);
        repo.save(new Subscription(account,"FREE",null));
        return current(account);
    }
    @Transactional
    public Map<String,Object> cancel(Account account){
        Subscription s=repo.findFirstByAccountIdAndStatusOrderByStartedAtDesc(account.getId(),"ACTIVE")
                .orElseThrow(()->new IllegalArgumentException("No active subscription found."));
        s.cancel(); repo.save(s);
        return Map.of("plan",s.getPlanKey(),"status",s.getStatus(),
                "cancelAtPeriodEnd",s.isCancelAtPeriodEnd(),
                "endsAt",s.getEndsAt()==null?"":s.getEndsAt().toString(),
                "cancelledAt",s.getCancelledAt().toString(),"demo",true);
    }
    @Transactional
    public Map<String,Object> activateVerifiedPayment(Account account,String plan,Instant paymentAt){
        if(!"PLUS".equals(plan)) throw new IllegalArgumentException("Unsupported paid plan.");
        Instant now=Instant.now();
        var active=repo.findFirstByAccountIdAndStatusOrderByStartedAtDesc(account.getId(),"ACTIVE");
        if(active.isPresent()&&"PLUS".equals(active.get().getPlanKey())
                &&active.get().getEndsAt()!=null&&active.get().getEndsAt().isAfter(now)){
            active.get().renew(now,paymentAt); repo.save(active.get());
        } else {
            active.ifPresent(Subscription::cancel);
            Subscription created=new Subscription(account,"PLUS",now.plus(30,ChronoUnit.DAYS));
            created.recordPayment(paymentAt); repo.save(created);
        }
        return current(account);
    }
    @Transactional
    public void revokeVerifiedRefund(Account account,Instant paymentAt){
        repo.findFirstByAccountIdAndStatusOrderByStartedAtDesc(account.getId(),"ACTIVE")
                .filter(s->s.getLastPaymentAt()!=null&&s.getLastPaymentAt().equals(paymentAt))
                .ifPresent(s->{s.revokeForRefund();repo.save(s);});
    }
    public boolean hasPaidAccess(Account account){
        return repo.findFirstByAccountIdAndStatusOrderByStartedAtDesc(account.getId(),"ACTIVE")
                .filter(s->"PLUS".equals(s.getPlanKey())&&s.getEndsAt()!=null&&s.getEndsAt().isAfter(Instant.now()))
                .isPresent();
    }
}