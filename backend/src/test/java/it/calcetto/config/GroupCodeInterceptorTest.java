package it.calcetto.config;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import tools.jackson.databind.ObjectMapper;

class GroupCodeInterceptorTest {
    private final GroupCodeInterceptor interceptor =
            new GroupCodeInterceptor("test-group-code", new ObjectMapper());

    @Test
    void allowsRequestsWithTheConfiguredCode() throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader(GroupCodeInterceptor.HEADER_NAME, "test-group-code");
        MockHttpServletResponse response = new MockHttpServletResponse();

        assertTrue(interceptor.preHandle(request, response, new Object()));
        assertEquals(200, response.getStatus());
    }

    @Test
    void rejectsIncorrectCodesWithoutEchoingTheCode() throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader(GroupCodeInterceptor.HEADER_NAME, "wrong-code");
        MockHttpServletResponse response = new MockHttpServletResponse();

        assertFalse(interceptor.preHandle(request, response, new Object()));
        assertEquals(401, response.getStatus());
        assertTrue(response.getContentAsString().contains("Codice di accesso non valido."));
        assertTrue(!response.getContentAsString().contains("wrong-code"));
    }

    @Test
    void rejectsRequestsWithoutTheGroupCode() throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest();
        MockHttpServletResponse response = new MockHttpServletResponse();

        assertFalse(interceptor.preHandle(request, response, new Object()));
        assertEquals(401, response.getStatus());
    }

    @Test
    void allowsCorsPreflightRequestsWithoutTheGroupCode() throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest("OPTIONS", "/api/v1/state");
        MockHttpServletResponse response = new MockHttpServletResponse();

        assertTrue(interceptor.preHandle(request, response, new Object()));
        assertEquals(200, response.getStatus());
    }
}
