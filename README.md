# SIEM Project

A Security Information and Event Management (SIEM) system with backend, frontend, and processing modules.

## Run

Requirements: Node.js and a MySQL server with an empty `siem` database.

```bash
cp .env.example .env      # then fill in JWT_SECRET and DB_PASSWORD
npm install
npm start                 # backend on http://localhost:5000

cd frontend
npm install
npm start                 # frontend on http://localhost:3000
```

The `.csv` and `.txt` files at the root are sample logs you can upload to try the analysis.
