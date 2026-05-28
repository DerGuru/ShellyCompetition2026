Setup:
- Tecalor TTF 7 cool heat pump cBj. 2013 (no smart home interface, no modbus, not TCP/IP, no internet conenction, only CAN-BUS)
- Shelly 2PM Gen4 2 Channels mit den Stellmotoren der Fussbodenheizung verbunden.
- Moes zigbee Thermostat - Bedarf leiter mit dem Input des Shelly 2PM verbunden, damit die Ventile geöffnet werden, wenn Wärmebedarf besteht. Das Thermostat misst die Raumtemperatur und meldet den Bedarf über den Input des Shelly 2PM.
- Home Assistant Green mit ZHA
- Shelly BLU Door/Window Sensor als BTHome Komponente im HomeAssistant
- Crowpanel HMI 5" (https://www.elecrow.com/wiki/esp32-display-502727-intelligent-touch-screen-wi-fi26ble-800480-hmi-display.html) mit einem CAN-BUS Shield als Visualisierung und Brücke zwischen CAN-BUS und HomeAssistant. OneESP32ToRuleThemAll highly modified firmware, see [here](https://github.com/DerGuru/OneESP32ToRuleThemAll)

Ziel:
- Wenn ein Fenster offen ist und der Heizmodus an, dann sollen die Heizungsventile zu bleiben, damit nicht geheizt wird, wenn die Wärme rausgeht. Aber auch nur solange kein Frostwächter angeht. Dafür werden die Thermostate bei geöffnetem FEnser ausgeschaltet. De FRostwächter im Thermostat sorgt dafür dass der Boden nicht einfriert und meldet Bedarf bei <5°C.
- Im Heizbetrieb sollen die VEntile durch die BEdarfsmeldung des Thermostats geöffnet werden, damit die Wärme ins Zimmer kommt. Sobald die Zieltemperatur erreicht ist, sollen sie wieder geschlossen werden.
- Im Kühlmodus sollen die VEntile immer offen sein. Die passive Kühling der Wärmepumpe darf auch an bleiben, wenn ein Fenster offen ist. 
- 