package io.storyspace.reviews;

import io.storyspace.accounts.Account;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "moderation_events")
public class ModerationEvent {
    @Id @GeneratedValue private UUID id;
    @ManyToOne(optional = false) @JoinColumn(name = "moderator_id") private Account moderator;
    @Column(nullable = false, length = 32) private String targetType;
    @Column(nullable = false) private UUID targetId;
    @Column(nullable = false, length = 32) private String action;
    @Column(length = 16) private String previousStatus;
    @Column(nullable = false, length = 16) private String newStatus;
    @Column(length = 400) private String note;
    @Column(nullable = false) private Instant createdAt = Instant.now();
    protected ModerationEvent() {}
    public ModerationEvent(Account moderator, String targetType, UUID targetId, String action, String previousStatus, String newStatus, String note) {
        this.moderator=moderator; this.targetType=targetType; this.targetId=targetId; this.action=action;
        this.previousStatus=previousStatus; this.newStatus=newStatus; this.note=note==null?null:note.trim();
    }
    public UUID getId(){return id;} public Account getModerator(){return moderator;} public String getTargetType(){return targetType;}
    public UUID getTargetId(){return targetId;} public String getAction(){return action;} public String getPreviousStatus(){return previousStatus;}
    public String getNewStatus(){return newStatus;} public String getNote(){return note;} public Instant getCreatedAt(){return createdAt;}
}