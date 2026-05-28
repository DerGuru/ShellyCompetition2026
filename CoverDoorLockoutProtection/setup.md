# Cover Door Lockout Protection

**Category:** Scripting Master | **Shelly Smart Home Challenge 2026**

---

## The Problem

My grandmother-in-law has had automated window covers for as long as I've known her. Her late husband used to program them to open and close at specific times. After his passing, the timers were stuck — never quite matching her preferences. So it became my job as the "tech guy" to adjust the times. Eight windows, fiddly buttons, one press per minute of adjustment. Since she lives a 2-hour drive away and I don't visit every week, each visit turned into a cover-programming session.

**But the real danger:** When the balcony door is open and the cover rolls down on schedule, you get locked out. No outside handle, no key on you — a classic lockout accident waiting to happen.

## The Solution

A Shelly script that controls covers on a schedule **while preventing them from closing whenever the door is open**.

### Core Logic (Policy)

```
Door OPEN   → VETO: cover stays/goes UP (regardless of schedule)
Door CLOSED → cover follows the schedule target (open/close)
```

### Execution Flow

```mermaid
graph TD
    Start["Script Start"] --> Refresh["refreshStatus()"]
    Refresh --> Parse["parseStatus(res)"]
    Parse --> Enforce["enforcePolicy()"]

    Schedule["Schedule: setTarget('open'/'close')"] --> SetTarget["setTarget(t)"]
    SetTarget --> Valid{"'open' or 'close'?"}
    Valid -- No --> Ignore["Ignored"]
    Valid -- Yes --> WriteTarget["state.target = t"]
    WriteTarget --> Refresh2["refreshStatus()"]
    Refresh2 --> Enforce

    DoorEvent["Door Sensor Event"] --> Debounce{"Debounced?"}
    Debounce -- No --> Drop["Dropped"]
    Debounce -- Yes --> UpdateDoor["state.doorOpen = value"]
    UpdateDoor --> Enforce

    CoverEvent["Cover Status Event"] --> UpdateCover["state.coverState = state"]

    Enforce --> DoorCheck{"state.doorOpen?"}
    DoorCheck -- "true (open)" --> Veto["VETO → doOpen()"]
    DoorCheck -- "false (closed)" --> TargetCheck{"state.target?"}

    TargetCheck -- "'open'" --> Open["doOpen()"]
    TargetCheck -- "'close'" --> Close["doClose()"]
    TargetCheck -- "null" --> Nothing["Do nothing"]
```

## Hardware

| Device | Role |
|--------|------|
| **Shelly 2PM Gen4** | Cover control + script host (Gen3 also works) |
| **Shelly Plus 2PM** | Cover control for Windows, no scripting, schedule only |
| **Shelly BLU Door/Window Sensor** | Detects door open/closed state (BTHome) |
| **Bosch Smart Home Wall Switch** | Physical wall switch for manual override |

## Setup Guide

### 1. Pair BLU Sensor

Add the Shelly BLU Door/Window Sensor as a BTHome component to the Shelly 2PM via the Shelly App. Note the **Sensor ID** (e.g. `202`).

### 2. Upload Script

Paste [`CoverControl.js`](CoverControl.js) into the Shelly Web UI under *Scripts*. Adjust the configuration:

```javascript
const DOOR_SENSOR_ID = 202;  // ← Your BTHome sensor ID
const COVER_ID = 0;          // ← Cover channel (usually 0)
```

Enable the script and turn on "Run on startup".

### 3. Create Schedules

Run the helper script from [`CreateTrigger.js`](CreateTrigger.js) once — it creates two schedules:

- **Sunset** → `setTarget('close')` (close cover)
- **Sunrise** → `setTarget('open')` (open cover)

### 4. Test

1. Open door → cover must stay up / go up
2. Call `setTarget('close')` with door open → cover stays up (VETO active)
3. Close door → cover moves to current target

## Design Decisions

- **Single State Object** — All mutable state in one place, easy to reason about
- **Event-driven** — Reacts instantly to door sensor events via `Shelly.addStatusHandler`
- **Debouncing** — Prevents flapping from noisy sensor contacts
- **Duplicate Command Guard** — Never sends the same command twice in a row
- **Pure Parsing** — `parseStatus()` is separated from policy logic
- **Fully Local** — Runs entirely on the Shelly device, no cloud dependency, no external server

## Shelly Features Used

- Shelly Scripting (mJS)
- BTHome sensor components
- `Shelly.GetStatus` API
- `Cover.Open` / `Cover.Close` RPC
- `Schedule.Create` with `@sunrise` / `@sunset`
- `Shelly.addStatusHandler` for real-time events

---

*Built for the Shelly Smart Home Challenge 2026 — Scripting Master category*

