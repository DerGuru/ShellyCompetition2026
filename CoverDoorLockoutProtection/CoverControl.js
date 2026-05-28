// RolloAussperrSchutz (Shelly Gen4) - DEBUG version
// Door open  -> VETO: cover OPEN
// Door closed -> follow target set by schedules (open/close)
// Schedules call: Script.Eval code="setTarget('open');" / "setTarget('close');"

// ---------- CONFIG ----------
const DEBUG = true;

const DOOR_SENSOR_ID = 202;     // bthomesensor:202 (true=open, false=closed)
const COVER_ID = 0;             // cover:0

const DEBOUNCE_MS = 500;

// ---------- STATE ----------
let state = {
  target: "open",         // "open" | "close" (set by schedule)
  doorOpen: false,        // assume closed on start
  coverState: "open",     // assume open on start
  lastDoorEventTs: 0,
  lastCmd: null
};

// ---------- LOGGING ----------
function log(msg) {
  if (!DEBUG) return;
  print("[RAS] " + msg);
}

function logState(prefix) {
  if (!DEBUG) return;
  print("target=" + state.target +
        " doorOpen=" + state.doorOpen +
        " coverState=" + state.coverState +
        " lastCmd=" + state.lastCmd);
}

// ---------- HELPERS ----------
function mustSendCmd(cmd) {
 
  if (state.lastCmd === cmd) {
    log("CMD blocked (same as last): " + cmd);
    return false;
  }
  state.lastCmd = cmd;
  return true;
}

function doOpen() {
  if (state.coverState === "open" || state.coverState === "opening") {
    log("Skipped (already open/opening).");
    return;
  }
  if (!mustSendCmd("open")) return;
  Shelly.call("Cover.Open", { id: COVER_ID });
}

function doClose() {
  if (state.coverState === "closed" || state.coverState === "closing") {
    log("Skipped (already closed/closing).");
    return;
  }
  if (!mustSendCmd("close")) return;
  Shelly.call("Cover.Close", { id: COVER_ID });
}

// Pull current status once (used on init + when needed)
function refreshStatus(cb, why) {
  log("refreshStatus() start. why=" + (why || "n/a"));
  Shelly.call("Shelly.GetStatus", {}, function (res, err) {
    if (err) {
      log("refreshStatus() ERROR: " + JSON.stringify(err));
      return;
    }
    parseStatus(res);
    if (cb) cb();
  });
}

// ---------- STATUS PARSING ----------
function parseStatus(res) {
  if (!res) return;

  // Door
  const dk = "bthomesensor:" + DOOR_SENSOR_ID;
  if (res[dk] && typeof res[dk].value === "boolean") {
    state.doorOpen = res[dk].value;
    log("parseStatus: door " + dk + " value=" + res[dk].value);
  } else {
    log("parseStatus: door " + dk + " not present / not boolean");
  }

  // Cover
  const ck = "cover:" + COVER_ID;
  if (res[ck] && typeof res[ck].state === "string") {
    state.coverState = res[ck].state;
    log("parseStatus: cover " + ck + " state=" + state.coverState);
  } else {
    log("parseStatus: cover " + ck + " not present / no state");
  }
}

// ---------- CORE POLICY ----------
function enforcePolicy() {
  logState();

  if (state.doorOpen) {
    log("VETO active: door is OPEN -> forcing cover OPEN");
    doOpen();
    return;
  }

  // Door closed -> follow target
  switch (state.target) {
    case "open":
      log("Door CLOSED, target=open -> opening cover");
      doOpen();
      break;
    case "close":
      log("Door CLOSED, target=close -> closing cover");
      doClose();
      break;
    default:
      log("Door CLOSED, but target=null -> doing nothing");
  }
}

// ---------- PUBLIC API (called by Schedule via Script.Eval) ----------
function setTarget(t) {
  switch (t) {
    case "open":
    case "close":
      state.target = t;
      refreshStatus(enforcePolicy, "setTarget(" + t + ")");
      break;
    default:
      log("setTarget ignored (invalid): " + t);
  }
}

function statusHandler(e) {
  // Door updates
  if (e.component === ("bthomesensor:" + DOOR_SENSOR_ID) &&
      e.delta && typeof e.delta.value === "boolean") {

    const now = Date.now();
    if (now - state.lastDoorEventTs < DEBOUNCE_MS) {
      log("Door event debounced. delta=" + JSON.stringify(e.delta));
      return;
    }
    state.lastDoorEventTs = now;
    state.doorOpen = e.delta.value;
    log("Door event: value=" + e.delta.value + " => doorOpen=" + state.doorOpen);
    enforcePolicy();
    return;
  }

  // Cover state updates
  if (e.component === ("cover:" + COVER_ID) && e.delta && typeof e.delta.state === "string") {
    state.coverState = e.delta.state;
    log("Cover event: state=" + state.coverState);
    return;
  }
}

// ---------- EVENTS ----------
Shelly.addStatusHandler(statusHandler);

// Init: fetch current states once
log("Script start. Initial refresh.");
refreshStatus(enforcePolicy, "init");
