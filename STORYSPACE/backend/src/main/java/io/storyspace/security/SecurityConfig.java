package io.storyspace.security;
import org.springframework.context.annotation.Bean;import org.springframework.context.annotation.Configuration;import org.springframework.http.HttpMethod;import org.springframework.security.config.annotation.web.builders.HttpSecurity;import org.springframework.security.config.http.SessionCreationPolicy;import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;import org.springframework.security.crypto.password.PasswordEncoder;import org.springframework.security.web.SecurityFilterChain;import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
@Configuration
@org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity
public class SecurityConfig {
 @Bean PasswordEncoder passwordEncoder(){return new BCryptPasswordEncoder();}
 // Web-only: the dedicated transcode worker profile runs with no HTTP
 // server (application-worker.yml), where no HttpSecurity bean exists.
 // PasswordEncoder/method security above stay available in both shapes.
 @Bean @org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication
 SecurityFilterChain security(HttpSecurity http,TokenAuthFilter tokenFilter)throws Exception{
  return http.csrf(c->c.disable()).cors(c->{}).sessionManagement(s->s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
   .authorizeHttpRequests(a->a.requestMatchers("/","/index.html","/sw.js","/manifest.webmanifest","/robots.txt","/sitemap.xml","/favicon.ico","/*.css","/*.js","/*.svg","/*.png","/*.jpg","/*.jpeg","/*.webp","/*.gif","/*.ico","/*.woff","/*.woff2","/*.ttf","/*.json","/*.webmanifest","/assets/**").permitAll()
    .requestMatchers("/api/auth/**","/api/catalog/**","/api/subscriptions/plans","/api/health","/error").permitAll()
    .requestMatchers(HttpMethod.GET,"/api/reviews/title/**","/api/social/profiles","/api/social/profiles/**").permitAll()
    // Public creator channel pages; only READY+PUBLIC videos list there.
    // /api/channels/mine still requires auth inside the controller.
    .requestMatchers(HttpMethod.GET,"/api/channels/*","/api/channels/*/videos","/api/channels/*/avatar","/api/discover/**").permitAll()
    // Public season/episode listing for catalogue series, same posture as
    // /api/catalog/**: the controller only lists published episodes of a
    // published title. Episode playback (/api/episodes/*/playback) stays
    // authenticated and paid-entitlement checked.
    .requestMatchers(HttpMethod.GET,"/api/titles/*/episodes").permitAll()
    // Public SEO/share cards; the service 404s anything not READY+PUBLIC
    // +in-rights, so a share link can never expose a private title.
    .requestMatchers(HttpMethod.GET,"/share/videos/*","/share/channels/*").permitAll()
    // Public engagement reads (like/comment counts, visible comments) and
    // PUBLIC playlist pages; the service 404s anything not public. Writes,
    // /api/playlists/mine and /watch-later still require auth in-controller.
    .requestMatchers(HttpMethod.GET,"/api/videos/*/engagement","/api/videos/*/comments","/api/videos/*/comments/*/replies","/api/videos/*/captions","/api/videos/*/captions/*","/api/playlists/*").permitAll()
    // Payment providers have no user bearer token; the webhook signature is the
    // authentication, verified in PaymentWebhookService (fail-closed when the
    // provider is disabled). Permit exactly this route and method, nothing else.
    .requestMatchers(HttpMethod.POST,"/api/payments/webhook").permitAll()
    // HLS players cannot send Authorization headers on manifest/segment
    // requests; the short-lived signed stream token is the authentication,
    // verified (with entitlement) in PlaybackService on every request.
    // Only the 3-segment manifest/segment GET shapes are permitted;
    // session/progress/continue-watching stay bearer-authenticated.
    .requestMatchers(HttpMethod.GET,"/api/playback/*/master.m3u8","/api/playback/*/*/*").permitAll()
    .anyRequest().authenticated())
   .addFilterBefore(tokenFilter,UsernamePasswordAuthenticationFilter.class).build();
 }
}