package it.calcetto.api;

import org.junit.jupiter.api.Test;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import it.calcetto.config.GroupCodeInterceptor;
import it.calcetto.service.GameService;

@WebMvcTest({ AccessController.class, GameController.class, PlayerController.class })
class ControllerMappingsTest {
    @MockitoBean
    private GameService gameService;

    @MockitoBean
    private GroupCodeInterceptor groupCodeInterceptor;

    @Test
    void controllersHaveNoConflictingMappings() {
    }
}
