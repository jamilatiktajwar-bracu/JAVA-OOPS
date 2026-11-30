package io.storyspace.api;

import io.storyspace.api.ApiDtos.ModerationEventDto;
import io.storyspace.reviews.ModerationEventRepository;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/admin/moderation/events")
@PreAuthorize("hasRole('ADMIN')")
public class AdminModerationAuditController {
    private final ModerationEventRepository events;
    public AdminModerationAuditController(ModerationEventRepository events){this.events=events;}
    @GetMapping
    public List<ModerationEventDto> list(){
        return events.findTop100ByOrderByCreatedAtDesc().stream().map(e ->
            new ModerationEventDto(e.getId(),e.getModerator()==null?"Former member":e.getModerator().getDisplayName(),e.getTargetType(),e.getTargetId(),
                e.getAction(),e.getPreviousStatus(),e.getNewStatus(),e.getNote(),e.getCreatedAt())
        ).toList();
    }
}