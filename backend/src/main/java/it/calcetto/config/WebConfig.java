package it.calcetto.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class WebConfig implements WebMvcConfigurer {
    private final GroupCodeInterceptor groupCodeInterceptor;
    private final String allowedOrigin;

    public WebConfig(
            GroupCodeInterceptor groupCodeInterceptor,
            @Value("${app.cors.allowed-origin:http://localhost:4200}") String allowedOrigin) {
        this.groupCodeInterceptor = groupCodeInterceptor;
        this.allowedOrigin = allowedOrigin;
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(groupCodeInterceptor).addPathPatterns("/api/**");
    }

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/api/**")
                .allowedOrigins(allowedOrigin)
                .allowedMethods("GET", "POST", "PUT", "OPTIONS")
                .allowedHeaders("Content-Type", GroupCodeInterceptor.HEADER_NAME)
                .maxAge(3600);
    }
}
