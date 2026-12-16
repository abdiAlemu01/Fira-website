// db.js
import { neon, neonConfig, types } from "@neondatabase/serverless";
import dotenv from "dotenv";
dotenv.config();

// Timestamp columns are `TIMESTAMP` (without time zone) and Postgres fills them
// in UTC. By default they would be parsed in the Node process's local time zone,
// shifting every date whenever the server isn't running in UTC. Read them as UTC.
const TIMESTAMP_WITHOUT_TZ_OID = 1114;
types.setTypeParser(TIMESTAMP_WITHOUT_TZ_OID, (value) =>
  value === null ? null : new Date(`${value.replace(" ", "T")}Z`)
);

const { PGHOST, PGDATABASE, PGUSER, PGPASSWORD, NEON_FETCH_ENDPOINT } = process.env;

// Optional: point the Neon HTTP driver at a local proxy (e.g. local-neon-http-proxy)
// so development and tests can run against a throwaway Postgres instead of production.
if (NEON_FETCH_ENDPOINT) {
  neonConfig.fetchEndpoint = NEON_FETCH_ENDPOINT;
}

export const sql = neon(
  `postgresql://${PGUSER}:${PGPASSWORD}@${PGHOST}/${PGDATABASE}?sslmode=require`
);
