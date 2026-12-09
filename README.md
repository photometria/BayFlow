# BayFlow
A campus makerspace print queue built with Java 21, Spring Boot, PostgreSQL and plain JavaScript.

## Run locally
Start Docker Desktop with Linux containers enabled. From the directory containing compose.yaml run `docker compose up --build`, then open http://localhost:8080.

## Check the first milestone
Submit a job named Camera mount with PLA. Submit a second job named Dial with PETG. Both should appear as WAITING, oldest first. Refresh the page. Run `docker compose down` and `docker compose up -d`, then refresh once the app is ready. Both jobs should retain their original arrival times. The named volume stores the database across restarts.

GET /api/jobs lists jobs. POST /api/jobs accepts a JSON body such as {"label":"Camera mount","material":"PLA"} and returns the created job. The database supplies its status and arrival time.

## Next milestone
Add printers and an operator action to claim a waiting job. Exercise two simultaneous claims against a single available printer and verify exactly one succeeds. Then implement completion and queue advancement.
