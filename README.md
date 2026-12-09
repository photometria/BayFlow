# BayFlow

BayFlow is a 3D print queue system. Enter a job name and choose a material to add a print to the queue. Jobs appear in the order they were submitted, with the oldest at the top. Each entry shows its material, status, and arrival time.

The web page uses plain JavaScript. A Spring Boot API written in Java 21 handles submissions and stores the queue in PostgreSQL.

## Run locally

Start Docker Desktop, then run this command from the folder containing `compose.yaml`:

```sh
docker compose up --build -d
```

Open [localhost:8080](http://localhost:8080) and submit a print job. You can choose PLA, PETG, or TPU. New jobs start with the status `WAITING`.

When you're done, run `docker compose down`. PostgreSQL keeps the queue in a Docker volume, so your jobs will still be there the next time you run `docker compose up -d`.

## API

- `GET /api/jobs` returns the queue, oldest job first.
- `POST /api/jobs` adds a job and returns the saved entry. For example, send `{"label":"Camera mount","material":"PLA"}` as JSON.

## Planned features

The next step is printer assignment. If two operators try to assign work to the same printer at the same time, only one job should start. Once a print finishes, the operator should be able to mark it complete and start the next job.
