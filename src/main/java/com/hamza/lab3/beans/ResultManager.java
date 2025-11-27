package com.hamza.lab3.beans;

import com.hamza.lab3.model.Result;
import jakarta.annotation.PostConstruct;
import jakarta.annotation.Resource;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Named;
import javax.sql.DataSource;
import java.io.Serializable;
import java.sql.*;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.logging.Level;
import java.util.logging.Logger;

@Named
@ApplicationScoped
public class ResultManager implements Serializable {
    private static final Logger LOGGER = Logger.getLogger(ResultManager.class.getName());
    private static final String DATASOURCE_JNDI = "java:jboss/datasources/PostgresDS";

    @Resource(lookup = DATASOURCE_JNDI)
    private DataSource dataSource;

    private List<Result> results;

    @PostConstruct
    public void init() {
        results = Collections.synchronizedList(new ArrayList<>());
        loadAllResults();
    }

    private void loadAllResults() {
        String SQL = "SELECT id, x_coord, y_coord, r_param, hit, created_at FROM results ORDER BY created_at DESC";

        try (Connection conn = dataSource.getConnection();
             Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(SQL)) {

            while (rs.next()) {
                Result r = new Result();
                r.setId(rs.getLong("id"));
                r.setX(rs.getDouble("x_coord"));
                r.setY(rs.getDouble("y_coord"));
                r.setR(rs.getDouble("r_param"));
                r.setHit(rs.getBoolean("hit"));

                Timestamp ts = rs.getTimestamp("created_at");
                if (ts != null) {
                    r.setCreatedAt(ts.toInstant().atZone(ZoneId.systemDefault()).toLocalDateTime());
                }
                results.add(r);
            }
        } catch (SQLException e) {
            LOGGER.log(Level.SEVERE, "Error loading results from database", e);
        }
    }

    public void clearResults() {
        String SQL = "TRUNCATE TABLE results"; // Faster than DELETE
        try (Connection conn = dataSource.getConnection();
             Statement stmt = conn.createStatement()) {

            stmt.executeUpdate(SQL);
            results.clear(); // Clear the list in memory

        } catch (SQLException e) {
            LOGGER.log(Level.SEVERE, "Error clearing results", e);
        }
    }

    public void saveResult(Result newResult) {
        String SQL = "INSERT INTO results (x_coord, y_coord, r_param, hit, created_at) VALUES (?, ?, ?, ?, ?)";

        newResult.setCreatedAt(LocalDateTime.now());

        try (Connection conn = dataSource.getConnection();
             PreparedStatement pstmt = conn.prepareStatement(SQL, Statement.RETURN_GENERATED_KEYS)) {

            pstmt.setDouble(1, newResult.getX());
            pstmt.setDouble(2, newResult.getY());
            pstmt.setDouble(3, newResult.getR());
            pstmt.setBoolean(4, newResult.isHit());
            pstmt.setTimestamp(5, Timestamp.valueOf(newResult.getCreatedAt()));

            int affectedRows = pstmt.executeUpdate();

            if (affectedRows > 0) {
                try (ResultSet generatedKeys = pstmt.getGeneratedKeys()) {
                    if (generatedKeys.next()) {
                        newResult.setId(generatedKeys.getLong(1));
                    }
                }
                results.add(0, newResult);
            }
        } catch (SQLException e) {
            LOGGER.log(Level.SEVERE, "Error saving new result to database", e);
        }
    }

    public List<Result> getResults() {
        return Collections.unmodifiableList(results);
    }
}