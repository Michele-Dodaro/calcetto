package it.calcetto.api;

import java.util.List;

public record AppStateDto(List<PlayerDto> players, List<MatchDto> matches, List<RsvpDto> rsvps) {
}
