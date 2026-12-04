package vn.edu.aair.config;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.web.csrf.DefaultCsrfToken;

import java.util.concurrent.atomic.AtomicBoolean;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class SpaCsrfTokenRequestHandlerTest {

    @Test
    void acceptsPlainCookieTokenInBrowserRequestHeader() {
        var handler = new SecurityConfig.SpaCsrfTokenRequestHandler();
        var request = new MockHttpServletRequest();
        var response = new MockHttpServletResponse();
        var token = new DefaultCsrfToken("X-XSRF-TOKEN", "_csrf", "browser-cookie-token");
        var generated = new AtomicBoolean();

        handler.handle(request, response, () -> {
            generated.set(true);
            return token;
        });
        request.addHeader("X-XSRF-TOKEN", token.getToken());

        assertTrue(generated.get());
        assertEquals(token.getToken(), handler.resolveCsrfTokenValue(request, token));
    }
}
