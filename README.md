# BayFlow

BayFlow is a 3D print queue system built with Java 21, Spring Boot, PostgreSQL and plain JavaScript.

Submit a job with a name and material. Waiting jobs appear oldest first. Choose an available printer to start a job, then click **Finish print** to free the printer and move the job into the completed list. The operator chooses which job runs next.

## Run locally

Start Docker Desktop and run this command from the project folder.

```sh
docker compose up --build -d
```

Open [localhost:8080](http://localhost:8080). The two printers represent workstations in the queue. Operators update the job status manually. PostgreSQL saves jobs in a named volume across restarts.

## Printer assignments

If two operators start different jobs on the same printer, PostgreSQL allows only one running job for that printer. A partial unique index enforces this rule. The other request receives HTTP 409 and the page reloads the queue. A job can only start while waiting and can only finish while running.

## Test the queue

With Docker Compose 2.24.4 or newer and Node.js 20 or newer, run the following from the project folder.

```sh
node test-queue.mjs
```

The test starts a separate copy of BayFlow on a temporary port with its own database. It sends competing requests, checks that the losing job stays in the queue, and verifies that both printers can run jobs independently. It removes the test containers and volume when finished.

## API

| Method | Path | Action |
| --- | --- | --- |
| GET | `/api/jobs` | List jobs in submission order |
| POST | `/api/jobs` | Submit a job with JSON such as `{"label":"Camera mount","material":"PLA"}` |
| POST | `/api/jobs/{id}/start?printerId=1` | Start a waiting job on printer 1 or 2 |
| POST | `/api/jobs/{id}/finish` | Mark a running job as complete |
