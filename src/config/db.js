const useTrusted = process.env.DB_TRUSTED !== "false";
const sql = useTrusted ? require("mssql/msnodesqlv8") : require("mssql");

let poolPromise = null;

function buildConfig() {
  const server = process.env.DB_SERVER || "localhost";
  const database = process.env.DB_DATABASE || "CoworkDB";
  const driver = process.env.DB_DRIVER || "ODBC Driver 18 for SQL Server";

  if (useTrusted) {
    return {
      connectionString: `Driver={${driver}};Server=${server};Database=${database};Trusted_Connection=Yes;TrustServerCertificate=Yes;`,
      pool: {
        max: 10,
        min: 0,
        idleTimeoutMillis: 30000,
      },
    };
  }

  return {
    server,
    port: Number(process.env.DB_PORT || 1433),
    database,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    options: {
      encrypt: false,
      trustServerCertificate: true,
    },
    pool: {
      max: 10,
      min: 0,
      idleTimeoutMillis: 30000,
    },
  };
}

async function getPool() {
  if (!poolPromise) {
    const config = buildConfig();
    poolPromise = new sql.ConnectionPool(config)
      .connect()
      .then((pool) => {
        console.log(`Connected to SQL Server (${process.env.DB_DATABASE || "CoworkDB"})`);
        return pool;
      })
      .catch((err) => {
        poolPromise = null;
        console.error("SQL Server connection error:", err.message);
        throw err;
      });
  }
  return poolPromise;
}

module.exports = {
  sql,
  getPool,
};
