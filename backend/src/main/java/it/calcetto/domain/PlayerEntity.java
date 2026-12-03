package it.calcetto.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "players")
public class PlayerEntity {
    @Id
    private String id;

    @Column(nullable = false, unique = true, length = 100)
    private String name;

    protected PlayerEntity() {
    }

    public String getId() {
        return id;
    }

    public String getName() {
        return name;
    }
}
