package it.calcetto.service;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;

import jakarta.persistence.EntityNotFoundException;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import it.calcetto.api.AppStateDto;
import it.calcetto.api.CreateMatchRequest;
import it.calcetto.api.MatchDto;
import it.calcetto.api.PlayerDto;
import it.calcetto.api.RsvpDto;
import it.calcetto.domain.MatchEntity;
import it.calcetto.domain.ParticipationEntity;
import it.calcetto.domain.PlayerEntity;
import it.calcetto.domain.RsvpValue;
import it.calcetto.repository.MatchRepository;
import it.calcetto.repository.ParticipationRepository;
import it.calcetto.repository.PlayerRepository;

@Service
public class GameService {
    private static final ZoneId MATCH_TIME_ZONE = ZoneId.of("Europe/Rome");

    private final MatchRepository matchRepository;
    private final PlayerRepository playerRepository;
    private final ParticipationRepository participationRepository;
    private final Clock clock;

    public GameService(
            MatchRepository matchRepository,
            PlayerRepository playerRepository,
            ParticipationRepository participationRepository,
            Clock clock) {
        this.matchRepository = matchRepository;
        this.playerRepository = playerRepository;
        this.participationRepository = participationRepository;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<PlayerDto> players() {
        return playerRepository.findAllByOrderByNameAsc().stream()
                .map(player -> new PlayerDto(player.getId(), player.getName()))
                .toList();
    }

    @Transactional(readOnly = true)
    public AppStateDto state() {
        List<PlayerDto> players = playerRepository.findAllByOrderByNameAsc().stream()
                .map(player -> new PlayerDto(player.getId(), player.getName()))
                .toList();
        List<MatchDto> matches = matchRepository.findAllByOrderByDateAscStartTimeAsc().stream()
                .map(GameService::toDto)
                .toList();
        List<RsvpDto> rsvps = participationRepository.findAllForState().stream()
                .map(GameService::toDto)
                .toList();
        return new AppStateDto(players, matches, rsvps);
    }

    @Transactional
    public MatchDto createMatch(CreateMatchRequest request) {
        MatchEntity match = new MatchEntity(
                UUID.randomUUID(),
                request.date(),
                request.startTime(),
                request.field().trim(),
                request.requiredPlayers(),
                request.closeOffsetMinutes(),
                request.riskOffsetMinutes());
        return toDto(matchRepository.save(match));
    }

    @Transactional
    public RsvpDto setRsvp(UUID matchId, String playerId, RsvpValue value) {
        MatchEntity match = matchRepository.findByIdForUpdate(matchId)
                .orElseThrow(() -> new EntityNotFoundException("Partita non trovata."));
        PlayerEntity player = playerRepository.findById(playerId)
                .orElseThrow(() -> new EntityNotFoundException("Giocatore non trovato."));

        Instant now = clock.instant();
        Instant closesAt = LocalDateTime.of(match.getDate(), match.getStartTime())
                .atZone(MATCH_TIME_ZONE)
                .toInstant()
                .minusSeconds(match.getCloseOffsetMinutes() * 60L);
        if (!now.isBefore(closesAt)) {
            throw new IllegalStateException("Risposte chiuse per questa partita.");
        }

        ParticipationEntity participation = participationRepository
                .findByMatch_IdAndPlayer_Id(matchId, playerId)
                .orElseGet(() -> new ParticipationEntity(match, player, value, now));
        if (participation.getId() != null) {
            participation.update(value, now);
        }
        return toDto(participationRepository.save(participation));
    }

    private static MatchDto toDto(MatchEntity match) {
        return new MatchDto(
                match.getId(),
                match.getDate(),
                match.getStartTime().toString(),
                match.getField(),
                match.getRequiredPlayers(),
                match.getCloseOffsetMinutes(),
                match.getRiskOffsetMinutes());
    }

    private static RsvpDto toDto(ParticipationEntity participation) {
        return new RsvpDto(
                participation.getMatch().getId(),
                participation.getPlayer().getId(),
                participation.getValue(),
                participation.getAnsweredAt());
    }
}
