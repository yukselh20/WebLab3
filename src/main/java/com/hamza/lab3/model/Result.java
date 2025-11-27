package com.hamza.lab3.model;

import java.time.LocalDateTime;
import java.util.Date; // ADD THIS IMPORT
import java.time.ZoneId;


public class Result {

    private Long id;
    private double x;
    private double y;
    private double r;
    private boolean hit;
    private LocalDateTime createdAt;

    public Result() {
    }

    public Result(double x, double y, double r, boolean hit) {
        this.x = x;
        this.y = y;
        this.r = r;
        this.hit = hit;
    }


    public Date getCreatedAtUtilDate() {
        if (createdAt == null) return null;
        return Date.from(createdAt.atZone(ZoneId.systemDefault()).toInstant());
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public double getX() { return x; }
    public void setX(double x) { this.x = x; }
    public double getY() { return y; }
    public void setY(double y) { this.y = y; }
    public double getR() { return r; }
    public void setR(double r) { this.r = r; }
    public boolean isHit() { return hit; }
    public void setHit(boolean hit) { this.hit = hit; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public String getHitStatus() { return hit ? "Hit" : "Miss"; }
}