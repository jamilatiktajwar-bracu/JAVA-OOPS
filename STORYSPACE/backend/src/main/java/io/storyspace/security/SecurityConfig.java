package io.storyspace.security;
import org.springframework.context.annotation.Bean;import org.springframework.context.annotation.Configuration;import org.springframework.http.HttpMethod;import org.springframework.security.config.annotation.web.builders.HttpSecurity;import org.springframework.security.config.http.SessionCreationPolicy;import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;import org.springframework.security.crypto.password.PasswordEncoder;import org.springframework.security.web.SecurityFilterChain;import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
@Configuration
@org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity
public class SecurityConfig {
 @Bean PasswordEncoder passwordEncoder(){return new BCryptPasswordEncoder();}
 @Bean SecurityFilterChain security(HttpSecurity http,TokenAuthFilter tokenFilter)throws Exception{
  return http.csrf(c->c.disable()).cors(c->{}).sessionManagement(s->s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
   .authorizeHttpRequests(a->a.requestMatchers("/","/index.html","/sw.js","/manifest.webmanifest","/robots.txt","/sitemap.xml","/favicon.ico","/*.css","/*.js","/*.svg","/*.png","/*.jpg","/*.jpeg","/*.webp","/*.gif","/*.ico","/*.woff","/*.woff2","/*.ttf","/*.json","/*.webmanifest","/assets/**").permitAll()
    .requestMatchers("/api/auth/**","/api/catalog/**","/api/subscriptions/plans","/api/health","/error").permitAll()
    .requestMatchers(HttpMethod.GET,"/api/reviews/title/**","/api/social/profiles","/api/social/profiles/**").permitAll()
    // Payment providers have no user bearer token; the webhook signature is the
    // authentication, verified in PaymentWebhookService (fail-closed when the
    // provider is disabled). Permit exactly this route and method, nothing else.
    .requestMatchers(HttpMethod.POST,"/api/payments/webhook").permitAll()
    .anyRequest().authenticated())
   .addFilterBefore(tokenFilter,UsernamePasswordAuthenticationFilter.class).build();
 }
}