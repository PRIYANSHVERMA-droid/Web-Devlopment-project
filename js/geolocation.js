export function getCurrentCoordinates(timeoutMs = 10000) {
    return new Promise((resolve, reject) => {
        if (!('geolocation' in navigator)) {
            reject(new Error('Geolocation is not supported by your browser.'));
            return;
        }
        navigator.geolocation.getCurrentPosition(
            (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
            (err) => {
                if (err.code === err.PERMISSION_DENIED) {
                    reject(new Error('Location permission denied. Please allow location access in browser settings.'));
                } else if (err.code === err.POSITION_UNAVAILABLE) {
                    reject(new Error('Location information is unavailable right now.'));
                } else if (err.code === err.TIMEOUT) {
                    reject(new Error('Location request timed out. Please try again.'));
                } else {
                    reject(new Error('Unable to retrieve your location.'));
                }
            },
            { enableHighAccuracy: false, timeout: timeoutMs, maximumAge: 300000 }
        );
    });
}
