package it.calcetto.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;
import java.util.UUID;

import jakarta.persistence.EntityNotFoundException;

import org.junit.jupiter.api.Test;

import it.calcetto.api.RsvpDto;
import it.calcetto.domain.MatchEntity;
import it.calcetto.domain.ParticipationEntity;
import it.calcetto.domain.PlayerEntity;
import it.calcetto.domain.RsvpValue;
import it.calcetto.repository.MatchRepository;
import it.calcetto.repository.ParticipationRepository;
import it.calcetto.repository.PlayerRepository;

class GameServiceTest {
    private final MatchRepository matchRepository = mock(MatchRepository.class);
    private final PlayerRepository playerRepository = mock(PlayerRepository.class);
    private final ParticipationRepository participationRepository = mock(ParticipationRepository.class);
    private final Clock clock = Clock.fixed(Instant.parse("2026-12-03T10:00:00Z"), ZoneOffset.UTC);
    private final GameService service =
            new GameService(matchRepository, playerRepository, participationRepository, clock);

    @Test
    void savesRsvpAndUsesTheCurrentInstant() {
        UUID matchId = UUID.randomUUID();
        MatchEntity match = new MatchEntity(
                matchId,
                java.time.LocalDate.of(2026, 12, 4),
                java.time.LocalTime.of(20, 0),
                "Campo 1",
                10,
                120,
                1440);
        PlayerEntity player = mock(PlayerEntity.class);
        when(player.getId()).thenReturn("p-01");
        when(matchRepository.findByIdForUpdate(matchId)).thenReturn(Optional.of(match));
        when(playerRepository.findById("p-01")).thenReturn(Optional.of(player));
        when(participationRepository.findByMatch_IdAndPlayer_Id(matchId, "p-01"))
                .thenReturn(Optional.empty());
        when(participationRepository.save(any(ParticipationEntity.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        RsvpDto result = service.setRsvp(matchId, "p-01", RsvpValue.SI);

        assertEquals(matchId, result.matchId());
        assertEquals("p-01", result.playerId());
        assertEquals(RsvpValue.SI, result.value());
        assertEquals(clock.instant(), result.answeredAt());
        verify(participationRepository).save(any(ParticipationEntity.class));
    }

    @Test
    void rejectsAnRsvpAfterTheCloseDeadline() {
        UUID matchId = UUID.randomUUID();
        MatchEntity match = new MatchEntity(
                matchId,
                java.time.LocalDate.of(2026, 12, 3),
                java.time.LocalTime.of(11, 30),
                "Campo 1",
                10,
                120,
                1440);
        when(matchRepository.findByIdForUpdate(matchId)).thenReturn(Optional.of(match));
        when(playerRepository.findById("p-01")).thenReturn(Optional.of(mock(PlayerEntity.class)));

        assertThrows(IllegalStateException.class, () -> service.setRsvp(matchId, "p-01", RsvpValue.NO));
        verify(playerRepository).findById("p-01");
        verify(participationRepository, never()).save(any(ParticipationEntity.class));
    }

    @Test
    void rejectsAnUnknownMatch() {
        UUID matchId = UUID.randomUUID();
        when(matchRepository.findByIdForUpdate(matchId)).thenReturn(Optional.empty());

        assertThrows(EntityNotFoundException.class, () -> service.setRsvp(matchId, "p-01", RsvpValue.SI));
        verify(playerRepository, never()).findById("p-01");
    }
}
