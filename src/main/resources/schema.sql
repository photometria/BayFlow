CREATE TABLE IF NOT EXISTS print_jobs (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    label VARCHAR(100) NOT NULL CHECK (trim(label) <> ''),
    material VARCHAR(10) NOT NULL CHECK (material IN ('PLA', 'PETG', 'TPU')),
    status VARCHAR(10) NOT NULL DEFAULT 'WAITING',
    arrived_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Existing jobs keep their original status and arrival time.
ALTER TABLE print_jobs ADD COLUMN IF NOT EXISTS printer_id INTEGER
    CHECK (printer_id IN (1, 2));

-- Completed jobs retain their printer without blocking its next assignment.
CREATE UNIQUE INDEX IF NOT EXISTS one_running_job_per_printer
    ON print_jobs (printer_id) WHERE status = 'RUNNING';
