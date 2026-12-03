package it.calcetto.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import it.calcetto.domain.ParticipationEntity;

public interface ParticipationRepository extends JpaRepository<ParticipationEntity, Long> {
    Optional<ParticipationEntity> findByMatch_IdAndPlayer_Id(java.util.UUID matchId, String playerId);

    @EntityGraph(attributePaths = { "match", "player" })
    @Query("select p from ParticipationEntity p order by p.answeredAt, p.player.id")
    List<ParticipationEntity> findAllForState();

    @EntityGraph(attributePaths = { "match", "player" })
    @Query("select p from ParticipationEntity p where p.match.id = :matchId order by p.answeredAt, p.player.id")
    List<ParticipationEntity> findAllForMatch(@Param("matchId") java.util.UUID matchId);
}
