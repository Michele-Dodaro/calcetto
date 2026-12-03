package it.calcetto.config;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpMethod;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

import it.calcetto.api.ApiError;
import tools.jackson.databind.ObjectMapper;

@Component
public class GroupCodeInterceptor implements HandlerInterceptor {
    public static final String HEADER_NAME = "X-Group-Code";

    private final byte[] expectedCode;
    private final ObjectMapper objectMapper;

    public GroupCodeInterceptor(
            @Value("${app.group-access-code:}") String groupAccessCode,
            ObjectMapper objectMapper) {
        if (groupAccessCode.isBlank()) {
            throw new IllegalStateException("GROUP_ACCESS_CODE è obbligatorio per avviare il backend.");
        }
        this.expectedCode = groupAccessCode.getBytes(StandardCharsets.UTF_8);
        this.objectMapper = objectMapper;
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler)
            throws IOException {
        if (HttpMethod.OPTIONS.matches(request.getMethod())) {
            return true;
        }
        String providedCode = request.getHeader(HEADER_NAME);
        boolean valid = providedCode != null && MessageDigest.isEqual(
                expectedCode, providedCode.getBytes(StandardCharsets.UTF_8));
        if (valid) {
            return true;
        }

        response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
        response.setContentType("application/json");
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        objectMapper.writeValue(response.getWriter(), new ApiError("Codice di accesso non valido."));
        return false;
    }
}
