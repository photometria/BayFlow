package dev.bayflow;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/jobs")
public class JobController {
    public record Submission(String label, String material) {}
    public record Job(long id, String label, String material, String status, OffsetDateTime arrivedAt) {}

    private final JdbcClient db;

    public JobController(JdbcClient db) {
        this.db = db;
    }

    @GetMapping
    public List<Job> list() {
        return db.sql("SELECT * FROM print_jobs ORDER BY arrived_at, id")
            .query(Job.class).list();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Job submit(@RequestBody Submission input) {
        String label = input.label() == null ? "" : input.label().strip();
        if (label.isEmpty() || label.length() > 100 || input.material() == null
                || !Set.of("PLA", "PETG", "TPU").contains(input.material())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid label or material");
        }
        return db.sql("INSERT INTO print_jobs (label, material) VALUES (?, ?) RETURNING *")
            .param(label).param(input.material()).query(Job.class).single();
    }
}
