package it.calcetto.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import it.calcetto.domain.MatchEntity;

public interface MatchRepository extends JpaRepository<MatchEntity, UUID> {
    List<MatchEntity> findAllByOrderByDateAscStartTimeAsc();

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select m from MatchEntity m where m.id = :id")
    Optional<MatchEntity> findByIdForUpdate(@Param("id") UUID id);
}
