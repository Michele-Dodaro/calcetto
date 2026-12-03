package it.calcetto.api;

import java.time.LocalDate;
import java.util.UUID;

public record MatchDto(
        UUID id,
        LocalDate date,
        String startTime,
        String field,
        int requiredPlayers,
        int closeOffsetMinutes,
        int riskOffsetMinutes) {
}
