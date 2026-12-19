#pragma once

// ---- Location and units ----------------------------------------------------
// Leave both at 0 to look the location up from the network's public IP address.
#define LATITUDE 0.0
#define LONGITUDE 0.0
#define USE_FAHRENHEIT true

// How often to fetch the forecast, how soon to retry after a failure, and how
// old the last forecast may get before the error screen replaces it.
#define REFRESH_MINUTES 15
#define RETRY_MINUTES 2
#define STALE_HOURS 3

// Show the rain screen when the chance of precipitation in the next 12 hours is
// at least this many percent.
#define PRECIP_SHOW_MIN 20

// ---- WiFi -------------------------------------------------------------------
// At boot the toy first tries this 2.4 GHz network with the password saved
// during WiFi setup, then falls back to the saved network (and the setup portal).
// Leave empty to only use the saved network.
#define PREFERRED_WIFI_SSID "WeezyNet 2.4ghz"
#define PREFERRED_WIFI_TIMEOUT_MS 15000

// ---- Over-the-air updates ----------------------------------------------------
// The toy shows up on the network as OTA_HOSTNAME.local.  The password is set
// in ota_password.ini (not committed; see ota_password.example.ini), which
// platformio.ini passes to both the build and the uploader.
#define OTA_HOSTNAME "digitalsand"
#ifndef OTA_PASSWORD
#define OTA_PASSWORD ""
#endif

// ---- Hardware (matches the kit wiring and the carrier PCB) ------------------
#define LED_PIN 5      // D5 -> LED panel DIN
#define BUTTON_PIN 4   // D4 -> button to GND
#define SDA_PIN 21     // D21 -> GY-521 SDA
#define SCL_PIN 22     // D22 -> GY-521 SCL

// ---- LED matrix layout --------------------------------------------------------
// At boot the panel shows an orientation test: the top-left pixel is red, the
// rest of the top row green and the rest of the left column blue.  If that
// pattern shows up elsewhere, change these settings.
#define MATRIX_SERPENTINE true   // every other row runs backwards (most flexible panels)
#define MATRIX_ROTATION 3        // quarter turns, 0-3 (3 for this kit's panel)
#define MATRIX_FLIP_X true       // mirror left/right (true for this kit's panel)

// Brightness steps cycled by a long button press (0-255).  Keep them low on
// batteries: 64 LEDs at full white draw several amps.
#define BRIGHTNESS_LEVELS {6, 16, 40, 90}
#define DEFAULT_BRIGHTNESS_STEP 1

// Night dimming, by local time: from NIGHT_START_HOUR until NIGHT_END_HOUR the
// brightness is capped at NIGHT_BRIGHTNESS.
#define NIGHT_START_HOUR 0
#define NIGHT_END_HOUR 7
#define NIGHT_BRIGHTNESS 6

// ---- Shot tracker -------------------------------------------------------------
// A shot every SHOT_EVERY_DAYS days from the shot below, alternating sides; the
// calendar is fixed and a late shot doesn't move it.  On a shot day a beating
// heart joins the rotation, with a green dot in the bottom corner on the side to
// use.  Shake the toy to record the shot as taken.  If the day passes without
// that, the heart is the only screen and the dot turns red, until the toy is
// shaken or the next shot day comes.  Changing these values clears the record.
#define SHOT_EVERY_DAYS 3
#define LAST_SHOT_YEAR 2026
#define LAST_SHOT_MONTH 11
#define LAST_SHOT_DAY 2       // Monday
#define LAST_SHOT_SIDE 'R'    // side of that shot, 'L' or 'R'

// A shake is SHAKE_JOLTS jolts above SHAKE_G (in g; 1 g is resting) within
// SHAKE_WINDOW_MS.
#define SHAKE_G 2.0
#define SHAKE_JOLTS 4
#define SHAKE_WINDOW_MS 1500
// Shakes this close together are logged as one (see the shot log below).
#define SHAKE_LOG_GAP_MS 10000

// ---- Shot log -------------------------------------------------------------------
// Every shake and power-on is added to a Google Sheet when SHEET_LOG_URL is set.
// The URL and token live in sheet_log.ini (not committed; see
// sheet_log.example.ini and tools/shot_log.gs).

