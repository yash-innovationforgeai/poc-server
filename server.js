import http from "http";
import { Server as IOServer } from "socket.io";
import app from "./app.js";
import logger from "./config/logger.js";

// create server with socket.io
const server = http.createServer(app);
const io = new IOServer(server, { cors: { origin: "*" } });

/**
 * Workflow model - keeping original logic:
 * - 10 contracts
 * - 4 agents: A1 (Extract), A2 (Curation), A3 (Rights Avails), A4 (Royalties)
 * - statuses: "-", "Processing", "Complete", "HIL Required", "Re-injected"
 */

const AGENTS = ["A1", "A2", "A3", "A4"];
const STATUSES = ["-", "Processing", "Complete", "HIL Required", "Re-injected"];
let jobCounter = 0;
let contracts = [];
let eventLog = [];

/** helper: init job */
function initJob(count = 10) {
  jobCounter += 1;
  contracts = Array.from({ length: count }, (_, i) => ({
    id: `Contract-${String(i + 1).padStart(2, "0")}`,
    agents: { A1: "Processing", A2: "-", A3: "-", A4: "-" },
    retryCount: 0
  }));
  eventLog = [];
  emitStatus();
  logEvent("SYSTEM", `Job-${jobCounter} started with ${count} contracts`);
}

/** helper: log event (append + emit) */
function logEvent(contractId, message) {
  const entry = {
    ts: new Date().toISOString(),
    contractId,
    message
  };
  eventLog.unshift(entry); // newest first
  io.emit("log", entry);
}

/** helper: emit full status snapshot */
function emitStatus() {
  io.emit("status", { jobId: `job-${jobCounter}`, contracts, lastUpdated: new Date().toISOString() });
}

/** small random choice */
const randChoice = (arr) => arr[Math.floor(Math.random() * arr.length)];

/** simulation tick: progress contracts toward completion, include feedback loops */
function simulationTick() {
  // pick 0..3 contracts to update each tick
  const toUpdateCount = Math.floor(Math.random() * 4);
  for (let j = 0; j < toUpdateCount; j++) {
    const idx = Math.floor(Math.random() * contracts.length);
    const c = contracts[idx];

    // choose an agent to act on (prefer earlier agents that are Processing or "-")
    let agentKey = null;
    for (const a of AGENTS) {
      const st = c.agents[a];
      if (st === "Processing") { agentKey = a; break; }
    }
    if (!agentKey) {
      // pick next '-' agent if any
      const next = AGENTS.find(a => c.agents[a] === "-");
      agentKey = next || AGENTS[Math.floor(Math.random() * AGENTS.length)];
      // set to Processing first sometimes
      if (c.agents[agentKey] === "-") {
        c.agents[agentKey] = "Processing";
        logEvent(c.id, `${agentKey} → Processing`);
        continue;
      }
    }

    // simulate outcomes with weighted probabilities for realism
    const roll = Math.random();
    let newStatus;
    if (roll < 0.55) newStatus = "Complete";
    else if (roll < 0.8) newStatus = "Processing"; // continues
    else if (roll < 0.92) newStatus = "HIL Required";
    else newStatus = "Re-injected";

    // occasionally cause a regression (if later agent completes but earlier corrupted)
    if (newStatus === "Re-injected") {
      logEvent(c.id, `${agentKey} → Re-injected (forcing earlier correction)`);
      // pick an earlier agent to move to HIL or Processing
      const idxAgent = AGENTS.indexOf(agentKey);
      if (idxAgent > 0) {
        const earlier = AGENTS[Math.floor(Math.random() * idxAgent)];
        c.agents[earlier] = "HIL Required";
        logEvent(c.id, `${earlier} → HIL Required (due to downstream re-inject)`);
      }
    } else {
      const prev = c.agents[agentKey];
      c.agents[agentKey] = newStatus;
      if (prev !== newStatus) logEvent(c.id, `${agentKey} → ${newStatus}`);
      // if completed, start next agent
      if (newStatus === "Complete") {
        const idxAgent = AGENTS.indexOf(agentKey);
        if (idxAgent < AGENTS.length - 1) {
          const next = AGENTS[idxAgent + 1];
          if (c.agents[next] === "-") {
            c.agents[next] = "Processing";
            logEvent(c.id, `${next} → Processing`);
          }
        }
      }
    }

    // human-in-loop resolution: small chance to auto-resolve HIL to Complete after attempts
    for (const a of AGENTS) {
      if (c.agents[a] === "HIL Required") {
        if (Math.random() < 0.33) {
          c.agents[a] = "Complete";
          logEvent(c.id, `${a} → Complete (HIL resolved)`);
          const idxAgent = AGENTS.indexOf(a);
          const next = AGENTS[idxAgent + 1];
          if (idxAgent < AGENTS.length - 1 && c.agents[next] === "-") {
            c.agents[next] = "Processing";
            logEvent(c.id, `${next} → Processing`);
          }
        }
      }
    }
  }

  emitStatus();
}

/** tick interval */
let tickTimer = null;
function startSimulation() {
  if (tickTimer) return;
  tickTimer = setInterval(simulationTick, 3000); // every 3s
}

function stopSimulation() {
  if (tickTimer) { clearInterval(tickTimer); tickTimer = null; }
}

// add original endpoints to app
app.get("/status", (req, res) => {
  res.json({ jobId: `job-${jobCounter}`, contracts, lastUpdated: new Date().toISOString(), eventLog: eventLog.slice(0, 50) });
});

app.post("/trigger", (req, res) => {
  const count = req.body?.count || 10;
  initJob(count);
  startSimulation();
  res.json({ ok: true, jobId: `job-${jobCounter}`, contracts });
});

// socket connection handling
io.on("connection", (socket) => {
  logger.logBusinessEvent("socket_connected", { socketId: socket.id });
  // send initial snapshot
  socket.emit("status", { jobId: `job-${jobCounter}`, contracts, lastUpdated: new Date().toISOString() });
  // send last few logs
  eventLog.slice(0, 20).forEach(e => socket.emit("log", e));
  socket.on("trigger", (payload) => {
    const count = payload?.count || 10;
    initJob(count);
    startSimulation();
  });
  socket.on("disconnect", () => logger.logBusinessEvent("socket_disconnected", { socketId: socket.id }));
});

// start with first job
initJob(10);
startSimulation();

// start server
const PORT = process.env.PORT || 4000;

// graceful shutdown handling 
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  stopSimulation(); // clean up timers
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  stopSimulation(); // clean up timers
  process.exit(0);
});

// start server
server.listen(PORT, () => {
  logger.info(`Server started on port ${PORT}`, {
    port: PORT,
    environment: process.env.NODE_ENV || 'development',
    nodeVersion: process.version
  });
});

export { server, io };