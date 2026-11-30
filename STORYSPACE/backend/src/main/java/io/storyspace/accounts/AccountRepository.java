package io.storyspace.accounts;
import org.springframework.data.jpa.repository.JpaRepository;import java.util.*;
public interface AccountRepository extends JpaRepository<Account,UUID>{
 Optional<Account> findByEmailIgnoreCase(String email);
 boolean existsByEmailIgnoreCase(String email);
 List<Account> findTop20ByPublicProfileTrueOrderByDisplayNameAsc();
 List<Account> findTop20ByPublicProfileTrueAndDisplayNameContainingIgnoreCaseOrderByDisplayNameAsc(String query);
}