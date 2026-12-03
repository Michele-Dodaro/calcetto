package it.calcetto.api;

import java.util.UUID;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.ResponseStatus;

import it.calcetto.service.GameService;

@RestController
@RequestMapping("/api/v1")
public class GameController {
    private final GameService gameService;

    public GameController(GameService gameService) {
        this.gameService = gameService;
    }

    @PostMapping("/access")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void verifyAccessCode() {
    }

    @GetMapping("/state")
    public AppStateDto state() {
        return gameService.state();
    }

    @PostMapping("/matches")
    public ResponseEntity<MatchDto> createMatch(@Valid @RequestBody CreateMatchRequest request) {
        MatchDto created = gameService.createMatch(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/matches/{matchId}/rsvps/{playerId}")
    public RsvpDto setRsvp(
            @PathVariable UUID matchId,
            @PathVariable String playerId,
            @Valid @RequestBody RsvpRequest request) {
        return gameService.setRsvp(matchId, playerId, request.value());
    }
}
