package it.calcetto.api;

import java.time.LocalDate;
import java.time.LocalTime;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateMatchRequest(
        @NotNull LocalDate date,
        @NotNull LocalTime startTime,
        @NotBlank @Size(max = 160) String field,
        @Min(1) int requiredPlayers,
        @Min(0) int closeOffsetMinutes,
        @Min(0) int riskOffsetMinutes) {
}
