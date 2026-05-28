// Run this once in the Shelly script after creating the script for Cover Control in the editor to create the schedules:
const SCRIPT_ID = 1; // use the correct ID, usually it is 1

function addJob(timespec, label, code) {
  Shelly.call("Schedule.Create", {
    enable: true,
    timespec: timespec,
    calls: [{
      method: "Script.Eval",
      params: { id: SCRIPT_ID, code: code }
    }]
  }, function (res, err) {
    if (err) print("[SCH] ERR " + label + ": " + JSON.stringify(err));
    else print("[SCH] OK " + label + " schedule id=" + res.id + " timespec=" + timespec);
  });
}

// Exactly at sunset -> close
addJob("@sunset * * 0,1,2,3,4,5,6", "sunset->close", "setTarget('close');");

// Exactly at sunrise -> open
addJob("@sunrise * * 0,1,2,3,4,5,6", "sunrise->open", "setTarget('open');");
