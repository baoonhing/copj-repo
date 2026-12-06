/* global __dirname */
const { spawn } = require("child_process");
const http = require("http");
const path = require("path");

const ROOT_DIR = path.resolve(__dirname, "..");
const PORT = Number(process.env.PORT || 5000);

function isServerUp() {
  return new Promise((resolve) => {
    const req = http.get(`http://127.0.0.1:${PORT}/api/health`, { timeout: 1000 }, (res) => {
      res.resume();
      resolve(res.statusCode >= 200 && res.statusCode < 500);
    });
    req.on("error", () => resolve(false));
    req.on("timeout", () => {
      req.destroy();
      resolve(false);
    });
  });
}

async function main() {
  let apiProc = null;
  const alreadyUp = await isServerUp();

  if (!alreadyUp) {
    apiProc = spawn(process.execPath, [path.join(ROOT_DIR, "src/index.js")], {
      cwd: ROOT_DIR,
      stdio: ["ignore", "pipe", "pipe"],
    });
    apiProc.stdout.on("data", (chunk) => {
      process.stdout.write(`[API] ${chunk}`);
    });
    apiProc.stderr.on("data", (chunk) => {
      process.stderr.write(`[API] ${chunk}`);
    });
  } else {
    console.log(`[API] Server already running on port ${PORT}`);
  }

  const expoCli = path.join(ROOT_DIR, "node_modules/expo/bin/cli");
  const extraArgs = process.argv.slice(2);
  const expoProc = spawn(process.execPath, [expoCli, "start", ...extraArgs], {
    cwd: ROOT_DIR,
    stdio: "inherit",
  });

  const cleanup = () => {
    if (apiProc && !apiProc.killed) {
      apiProc.kill();
    }
  };

  process.on("SIGINT", () => {
    cleanup();
    process.exit(0);
  });
  process.on("SIGTERM", () => {
    cleanup();
    process.exit(0);
  });

  expoProc.on("exit", (code) => {
    cleanup();
    process.exit(code ?? 0);
  });
}

main().catch((err) => {
  console.error("Failed to start dev environment:", err);
  process.exit(1);
});
