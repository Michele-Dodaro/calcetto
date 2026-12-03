package it.calcetto.domain;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

@Entity
@Table(name = "participations", uniqueConstraints = {
        @UniqueConstraint(name = "uq_participations_match_player", columnNames = { "match_id", "player_id" })
})
public class ParticipationEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "match_id", nullable = false)
    private MatchEntity match;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "player_id", nullable = false)
    private PlayerEntity player;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 8)
    private RsvpValue value;

    @Column(name = "answered_at", nullable = false)
    private Instant answeredAt;

    protected ParticipationEntity() {
    }

    public ParticipationEntity(MatchEntity match, PlayerEntity player, RsvpValue value, Instant answeredAt) {
        this.match = match;
        this.player = player;
        this.value = value;
        this.answeredAt = answeredAt;
    }

    public void update(RsvpValue value, Instant answeredAt) {
        this.value = value;
        this.answeredAt = answeredAt;
    }

    public Long getId() {
        return id;
    }

    public MatchEntity getMatch() {
        return match;
    }

    public PlayerEntity getPlayer() {
        return player;
    }

    public RsvpValue getValue() {
        return value;
    }

    public Instant getAnsweredAt() {
        return answeredAt;
    }
}
