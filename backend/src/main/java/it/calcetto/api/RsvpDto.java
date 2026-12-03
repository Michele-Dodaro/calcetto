package it.calcetto.api;

import java.time.Instant;
import java.util.UUID;

import it.calcetto.domain.RsvpValue;

public record RsvpDto(UUID matchId, String playerId, RsvpValue value, Instant answeredAt) {
}
