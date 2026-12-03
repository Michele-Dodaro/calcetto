package it.calcetto.api;

import jakarta.validation.constraints.NotNull;

import it.calcetto.domain.RsvpValue;

public record RsvpRequest(@NotNull RsvpValue value) {
}
