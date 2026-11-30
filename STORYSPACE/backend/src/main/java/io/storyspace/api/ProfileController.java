package io.storyspace.api;
import io.storyspace.api.ApiDtos.*;import io.storyspace.service.*;import org.springframework.web.bind.annotation.*;import jakarta.validation.Valid;
@RestController @RequestMapping("/api/profile")public class ProfileController {private final CurrentAccount current;private final AccountService service;private final AccountDeletionService deletion;public ProfileController(CurrentAccount c,AccountService s,AccountDeletionService d){current=c;service=s;deletion=d;}
 @GetMapping public Profile me(){return service.profile(current.require());}
 @PutMapping("/preferences")public Profile update(@Valid @RequestBody PreferenceRequest r){return service.update(current.require(),r);}
 @DeleteMapping @org.springframework.web.bind.annotation.ResponseStatus(org.springframework.http.HttpStatus.NO_CONTENT)
 public void delete(@Valid @RequestBody PasswordConfirmationRequest r){deletion.delete(current.require(),r.password());}
}