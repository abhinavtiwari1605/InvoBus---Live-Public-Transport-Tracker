// utils/eta.js
// Calculates ETA for each upcoming stop based on bus's current GPS position

const AVERAGE_SPEED_KMH = 20; // fallback speed if GPS speed is 0 or unavailable

/**
 * Haversine formula — distance in km between two GPS points
 */
function getDistanceKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) *
    Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Calculate ETA for every stop in the route
 *
 * @param {Array}  stops            - ordered stops array from Route (populated)
 * @param {Number} busLat           - current bus latitude
 * @param {Number} busLng           - current bus longitude
 * @param {Number} busSpeedKmh      - current bus speed in km/h (from GPS)
 * @param {Number} lastPassedIndex  - index of last passed stop
 *
 * @returns {Array} - array of { stopId, name, etaMinutes, etaText, distanceKm, passed }
 */
function calculateETA(stops, busLat, busLng, busSpeedKmh, lastPassedIndex) {
  const speed = (busSpeedKmh && busSpeedKmh > 2) ? busSpeedKmh : AVERAGE_SPEED_KMH;

  // Distance from bus to the NEXT stop
  const nextStopIndex = lastPassedIndex + 1;

  // Cumulative distance tracker
  let cumulativeDistKm = 0;

  return stops.map((s, i) => {
    const [sLng, sLat] = s.stop.location.coordinates;
    const stopName     = s.stop.name;
    const stopId       = s.stop._id;

    // Already passed
    if (i <= lastPassedIndex) {
      return {
        stopId,
        name:        stopName,
        order:       s.order,
        etaMinutes:  null,
        etaText:     "Passed",
        distanceKm:  0,
        passed:      true,
        isCurrent:   i === lastPassedIndex,
      };
    }

    // Next stop — calculate distance from bus to it directly
    if (i === nextStopIndex) {
      cumulativeDistKm = getDistanceKm(busLat, busLng, sLat, sLng);
    } else {
      // For stops after next — add segment distance from previous stop
      const prev = stops[i - 1];
      const [prevLng, prevLat] = prev.stop.location.coordinates;
      cumulativeDistKm += getDistanceKm(prevLat, prevLng, sLat, sLng);
    }

    const etaMinutes = Math.round((cumulativeDistKm / speed) * 60);
    const etaText    = formatETA(etaMinutes);

    return {
      stopId,
      name:        stopName,
      order:       s.order,
      etaMinutes,
      etaText,
      distanceKm:  Math.round(cumulativeDistKm * 10) / 10,
      passed:      false,
      isCurrent:   false,
    };
  });
}

/**
 * Format minutes into human-readable ETA string
 */
function formatETA(minutes) {
  if (minutes <= 0)  return "Arriving now";
  if (minutes === 1) return "~1 min";
  if (minutes < 60)  return `~${minutes} mins`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `~${h}h ${m}m` : `~${h}h`;
}

module.exports = { calculateETA, getDistanceKm };