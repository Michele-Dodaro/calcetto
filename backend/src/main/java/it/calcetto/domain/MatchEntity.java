package it.calcetto.domain;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "matches")
public class MatchEntity {
    @Id
    private UUID id;

    @Column(name = "match_date", nullable = false)
    private LocalDate date;

    @Column(name = "start_time", nullable = false)
    private LocalTime startTime;

    @Column(nullable = false, length = 160)
    private String field;

    @Column(name = "required_players", nullable = false)
    private int requiredPlayers;

    @Column(name = "close_offset_minutes", nullable = false)
    private int closeOffsetMinutes;

    @Column(name = "risk_offset_minutes", nullable = false)
    private int riskOffsetMinutes;

    protected MatchEntity() {
    }

    public MatchEntity(
            UUID id,
            LocalDate date,
            LocalTime startTime,
            String field,
            int requiredPlayers,
            int closeOffsetMinutes,
            int riskOffsetMinutes) {
        this.id = id;
        this.date = date;
        this.startTime = startTime;
        this.field = field;
        this.requiredPlayers = requiredPlayers;
        this.closeOffsetMinutes = closeOffsetMinutes;
        this.riskOffsetMinutes = riskOffsetMinutes;
    }

    public UUID getId() {
        return id;
    }

    public LocalDate getDate() {
        return date;
    }

    public LocalTime getStartTime() {
        return startTime;
    }

    public String getField() {
        return field;
    }

    public int getRequiredPlayers() {
        return requiredPlayers;
    }

    public int getCloseOffsetMinutes() {
        return closeOffsetMinutes;
    }

    public int getRiskOffsetMinutes() {
        return riskOffsetMinutes;
    }
}
