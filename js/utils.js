/* =====================================================
   FOREKEY - HELPER UTILITIES (js/utils.js)
   Simple string and date/time formatting helpers
===================================================== */

/**
 * Cleans up a city input string by trimming extra spaces
 * and collapsing multiple spaces into a single space.
 */
export function sanitizeCityName(raw) {
    if (typeof raw !== 'string') {
        return '';
    }
    const parts = raw.trim().split(' ');
    const cleanParts = [];

    for (let i = 0; i < parts.length; i++) {
        if (parts[i] !== '') {
            cleanParts.push(parts[i]);
        }
    }

    return cleanParts.join(' ');
}

/**
 * Converts total integer seconds into "MM:SS" format.
 * Example: 60 -> "01:00", 42 -> "00:42"
 */
export function formatTime(totalSeconds) {
    const safeSeconds = Math.max(0, Math.floor(Number(totalSeconds) || 0));
    const minutes = Math.floor(safeSeconds / 60);
    const seconds = safeSeconds % 60;

    const minStr = String(minutes).padStart(2, '0');
    const secStr = String(seconds).padStart(2, '0');

    return `${minStr}:${secStr}`;
}

/**
 * Formats an ISO string or Date object into a readable local timestamp.
 * Example: "Nov 21, 2:30 PM"
 */
export function formatTimestamp(isoOrDate) {
    try {
        const date = isoOrDate ? new Date(isoOrDate) : new Date();
        if (isNaN(date.getTime())) {
            return 'Just now';
        }
        return date.toLocaleString('en-US', {
            month: 'short',
            day: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
            hour12: true
        });
    } catch (error) {
        return 'Just now';
    }
}
