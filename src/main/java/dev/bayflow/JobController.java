package dev.bayflow;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/jobs")
public class JobController {
    public record Submission(String label, String material) {}
    public record Job(long id, String label, String material, String status,
                      OffsetDateTime arrivedAt, Integer printerId) {}

    private final JdbcClient db;

    @PostMapping("/{id}/start")
    public Job start(@PathVariable long id, @RequestParam int printerId) {
        if (printerId != 1 && printerId != 2) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown printer");
        }
        try {
            return db.sql("""
                    UPDATE print_jobs SET status = 'RUNNING', printer_id = ?
                    WHERE id = ? AND status = 'WAITING'
                    RETURNING *
                    """)
                .param(printerId).param(id).query(Job.class).optional()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT, "Job unavailable"));
        } catch (DuplicateKeyException busy) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Printer in use", busy);
        }
    }

    @PostMapping("/{id}/finish")
    public Job finish(@PathVariable long id) {
        return db.sql("""
                UPDATE print_jobs SET status = 'DONE'
                WHERE id = ? AND status = 'RUNNING'
                RETURNING *
                """)
            .param(id).query(Job.class).optional()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT, "Job is not running"));
    }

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
