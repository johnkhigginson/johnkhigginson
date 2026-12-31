// Day and night for the home hero and header. Inlined in the head (Base.astro), so it runs before
// first paint. Plain self-contained JS: no imports. It only reads what weather.ts saved for this tab.
// Sets data-sky="day|dusk|night" and --night (0 to 1) on <html>. Colors live in the page CSS.
// The first sun times come from the visitor's time zone, so they can be off by up to about an hour.
// weather.ts then sends the real ones from /api/sky in a "sky" event.
// ?night=1 forces night, ?night=0 forces day, ?night=dusk forces dusk.
(function () {
  var root = document.documentElement;
  var forced = { 1: ["night", 1], 0: ["day", 0], dusk: ["dusk", 0.5] }[new URLSearchParams(location.search).get("night")];
  var DUSK = 40 * 60000;
  var RAD = Math.PI / 180;
  var timer = 0;
  var live = null; // { at: [lat, lon] | null, sun: [[rise, set], ...] | null }, seconds

  try {
    var saved = JSON.parse(sessionStorage.getItem("sky"));
    if (saved && Date.now() - saved.saved < 12 * 36e5) live = saved;
  } catch (e) {}

  // Rounded latitude and longitude of common zones.
  var ZONES = {
    "America/New_York": [41, -74], "America/Detroit": [42, -83], "America/Chicago": [42, -88],
    "America/Denver": [40, -105], "America/Boise": [44, -116], "America/Phoenix": [33, -112],
    "America/Los_Angeles": [34, -118], "America/Anchorage": [61, -150], "Pacific/Honolulu": [21, -158],
    "America/Toronto": [44, -79], "America/Vancouver": [49, -123], "America/Edmonton": [54, -113],
    "America/Winnipeg": [50, -97], "America/Halifax": [45, -64], "America/Mexico_City": [19, -99],
    "America/Bogota": [5, -74], "America/Lima": [-12, -77], "America/Santiago": [-33, -71],
    "America/Sao_Paulo": [-24, -47], "America/Argentina/Buenos_Aires": [-35, -58],
    "Europe/London": [52, 0], "Europe/Dublin": [53, -6], "Europe/Lisbon": [39, -9], "Europe/Madrid": [40, -4],
    "Europe/Paris": [49, 2], "Europe/Berlin": [53, 13], "Europe/Rome": [42, 12], "Europe/Stockholm": [59, 18],
    "Europe/Warsaw": [52, 21], "Europe/Athens": [38, 24], "Europe/Istanbul": [41, 29], "Europe/Moscow": [56, 38],
    "Africa/Cairo": [30, 31], "Africa/Lagos": [6, 3], "Africa/Johannesburg": [-26, 28], "Asia/Dubai": [25, 55],
    "Asia/Kolkata": [23, 79], "Asia/Calcutta": [23, 79], "Asia/Bangkok": [14, 101], "Asia/Singapore": [1, 104],
    "Asia/Shanghai": [31, 121], "Asia/Hong_Kong": [22, 114], "Asia/Tokyo": [36, 140], "Asia/Seoul": [38, 127],
    "Australia/Perth": [-32, 116], "Australia/Sydney": [-34, 151], "Australia/Melbourne": [-38, 145],
    "Pacific/Auckland": [-37, 175],
  };

  function place() {
    if (live && live.at) return live.at;
    var zone = "";
    try {
      zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    } catch (e) {}
    if (ZONES[zone]) return ZONES[zone];
    var year = new Date().getFullYear();
    var jan = new Date(year, 0, 1).getTimezoneOffset();
    var jul = new Date(year, 6, 1).getTimezoneOffset();
    // Standard time is the larger getTimezoneOffset (minutes west). Daylight saving in January means south.
    return [jan === jul ? 20 : jan > jul ? 40 : -35, -Math.max(jan, jul) / 4];
  }

  // Sunrise and sunset (ms) for the UTC day holding `time`. Returns "up" or "down" near the poles.
  function sun(time, lat, lon) {
    var date = new Date(time);
    var midnight = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
    var days = (midnight - Date.UTC(date.getUTCFullYear(), 0, 1)) / 864e5;
    var g = ((2 * Math.PI) / 365) * (days + (-lon / 15) / 24);
    var eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
    var dec = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
    var cos = Math.cos(90.833 * RAD) / (Math.cos(lat * RAD) * Math.cos(dec)) - Math.tan(lat * RAD) * Math.tan(dec);
    if (cos > 1) return "down";
    if (cos < -1) return "up";
    var half = (4 * Math.acos(cos)) / RAD;
    var noon = 720 - 4 * lon - eq;
    return [midnight + (noon - half) * 60000, midnight + (noon + half) * 60000];
  }

  // The fetched times (ms) while they cover this moment, else null.
  function real(at) {
    var list = live && live.sun;
    if (!list || !list.length || at < list[0][0] * 1000 || at >= list[list.length - 1][0] * 1000) return null;
    return list.map(function (s) {
      return [s[0] * 1000, s[1] * 1000];
    });
  }

  // [state, night amount, ms until it should be checked again]
  function now() {
    var at = Date.now();
    var where = place();
    var rise = Infinity; // next sunrise
    var set = -Infinity; // last sunset
    var days = real(at);
    // Fetched times and the formula differ by a minute or so, so they are never mixed.
    if (!days) {
      days = [];
      for (var d = -1; d <= 2; d++) {
        var guess = sun(at + d * 864e5, where[0], where[1]);
        if (d === 0 && guess === "up") return ["day", 0, 36e5];
        if (d === 0 && guess === "down") return ["night", 1, 36e5];
        if (guess !== "up" && guess !== "down") days.push(guess);
      }
    }
    for (var i = 0; i < days.length; i++) {
      var s = days[i];
      if (at >= s[0] && at < s[1]) return ["day", 0, s[1] - at];
      if (s[0] > at) rise = Math.min(rise, s[0]);
      if (s[1] <= at) set = Math.max(set, s[1]);
    }
    var after = at - set;
    var before = rise - at;
    if (after < DUSK) return ["dusk", after / DUSK, 60000];
    if (before < DUSK) return ["dusk", before / DUSK, 60000];
    return ["night", 1, before - DUSK];
  }

  function apply() {
    var sky = forced || now();
    root.setAttribute("data-sky", sky[0]);
    root.style.setProperty("--night", Math.round(sky[1] * 100) / 100);
    clearTimeout(timer);
    if (!forced) timer = setTimeout(update, Math.max(1000, Math.min(sky[2] + 500, 216e5)));
  }

  // Later changes may fade. The first paint never does.
  function update() {
    root.setAttribute("data-sky-live", "");
    apply();
  }

  apply();
  if (!forced) {
    document.addEventListener("sky", function (e) {
      live = e.detail;
      update();
    });
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) update();
    });
    window.addEventListener("pageshow", function (e) {
      if (e.persisted) update();
    });
  }
})();
