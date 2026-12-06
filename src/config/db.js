const sql = require("mssql");

const dbConfig = {
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    server: process.env.DB_SERVER || "localhost",
    port: Number(process.env.DB_PORT) || 1433,
    database: process.env.DB_NAME,
    options: {
        encrypt: false, // Tắt SSL khi chạy SQL Server ở máy cá nhân (local)
        trustServerCertificate: true,
    },
};

// Tạo một kết nối dùng chung cho toàn bộ backend
const poolPromise = new sql.ConnectionPool(dbConfig)
    .connect()
    .then((pool) => {
        console.log("Ket noi SQL Server thanh cong!");
        return pool;
    })
    .catch((err) => {
        console.error("Loi ket noi SQL Server:", err.message);
        throw err;
    });

module.exports = {
    sql,
    poolPromise,
};
