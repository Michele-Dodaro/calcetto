package it.calcetto.api;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import it.calcetto.service.GameService;

@RestController
@RequestMapping("/api/v1/players")
public class PlayerController {
    private final GameService gameService;

    public PlayerController(GameService gameService) {
        this.gameService = gameService;
    }

    @GetMapping
    public List<PlayerDto> players() {
        return gameService.players();
    }
}
