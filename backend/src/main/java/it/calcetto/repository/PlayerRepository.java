package it.calcetto.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import it.calcetto.domain.PlayerEntity;

public interface PlayerRepository extends JpaRepository<PlayerEntity, String> {
    List<PlayerEntity> findAllByOrderByNameAsc();
}
