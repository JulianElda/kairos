import QtPositioning
import QtQuick
import org.kde.kirigami as Kirigami
import org.kde.plasma.core as PlasmaCore
import org.kde.plasma.plasmoid

import "../code/requests.mjs" as Requests
import "../code/weather.mjs" as Weather

PlasmoidItem {
    id: root

    readonly property bool isAutomatic: Plasmoid.configuration.automaticLocation
    // Changes with every setting that decides the location.
    readonly property string locationSettings: JSON.stringify([isAutomatic, Plasmoid.configuration.cityName, Plasmoid.configuration.cityLatitude, Plasmoid.configuration.cityLongitude])

    // Where to fetch the weather for: { latitude, longitude, name }. The name is
    // undefined until Nominatim has answered.
    property var place
    property bool isPlaceMissing: false

    // What is on screen: { city, weather }. Replaced as a
    // whole, so that a city never shows the weather of another one.
    property var shown

    // See LastFetch in weather.mjs.
    property var lastFetch: ({})
    property bool isFetching: false
    // The running fetch: { name, weather }, and its number. An answer to an
    // earlier number belongs to an earlier location and is dropped.
    property var fetched
    property int fetchNumber: 0

    property double now: Date.now()

    // One of "loading", "no-location", "failed" and "weather".
    readonly property string panelState: {
        if (isPlaceMissing) {
            return "no-location";
        }
        if (shown) {
            return "weather";
        }
        return lastFetch.failedAt === undefined ? "loading" : "failed";
    }
    readonly property var view: panelState === "weather" ? Weather.getWeatherView(shown.weather, now) : undefined

    function refresh() {
        now = Date.now();
        if (isAutomatic) {
            locate();
        }
        if (place) {
            fetchWeather();
        }
    }

    function refreshIfOlderThan(maxAge) {
        now = Date.now();
        if (!isFetching && (place ? Weather.isRefreshDue(lastFetch, now, maxAge) : isAutomatic)) {
            refresh();
        }
    }

    function resetPlace() {
        fetchNumber++;
        isFetching = false;
        lastFetch = {};
        place = undefined;
        isPlaceMissing = false;

        if (isAutomatic) {
            // The last known position, until there is a new one.
            handlePosition();
            locate();
        } else if (Plasmoid.configuration.cityName) {
            place = {
                latitude: Plasmoid.configuration.cityLatitude,
                longitude: Plasmoid.configuration.cityLongitude,
                name: Plasmoid.configuration.cityName
            };
            fetchWeather();
        } else {
            isPlaceMissing = true;
        }
    }

    function locate() {
        positionTimeout.restart();
        positionSource.update();
    }

    function handlePosition() {
        const coordinate = positionSource.position.coordinate;
        if (!isAutomatic || !coordinate.isValid) {
            return;
        }
        positionTimeout.stop();
        isPlaceMissing = false;

        const hasMoved = !place || Weather.getDistance(place.latitude, place.longitude, coordinate.latitude, coordinate.longitude) > 1;
        if (hasMoved) {
            place = {
                latitude: coordinate.latitude,
                longitude: coordinate.longitude,
                name: undefined
            };
            fetchWeather();
        }
    }

    function handleNoPosition() {
        positionTimeout.stop();
        if (isAutomatic && !place) {
            isPlaceMissing = true;
        }
    }

    function fetchWeather() {
        const number = ++fetchNumber;
        const target = place;
        fetched = {
            name: target.name,
            weather: undefined
        };
        isFetching = true;
        fetchTimeout.restart();

        Requests.requestJson(Weather.getForecastUrl(target.latitude, target.longitude), (body, status) => {
            if (number !== fetchNumber) {
                return;
            }
            if (!body) {
                failFetch(status === 0);
                return;
            }
            fetched.weather = body;
            if (fetched.name !== undefined) {
                finishFetch();
            }
        });

        if (target.name === undefined) {
            Requests.requestJson(Weather.getLocationNameUrl(target.latitude, target.longitude), body => {
                if (number !== fetchNumber) {
                    return;
                }
                // An error comes with status 200 and without a name. The place
                // stays without one then, so the next refresh asks again.
                fetched.name = body?.name ?? "";
                target.name = fetched.name || undefined;
                if (fetched.weather) {
                    finishFetch();
                }
            });
        }
    }

    function finishFetch() {
        endFetch();
        shown = {
            city: fetched.name || "Current location",
            weather: fetched.weather
        };
        now = Date.now();
        lastFetch = {
            fetchedAt: now
        };
    }

    function failFetch(isOffline) {
        endFetch();
        lastFetch = {
            failedAt: Date.now(),
            fetchedAt: lastFetch.fetchedAt,
            isOffline: isOffline
        };
    }

    function endFetch() {
        fetchNumber++;
        fetchTimeout.stop();
        isFetching = false;
    }

    Plasmoid.icon: "weather-few-clouds"
    Plasmoid.status: PlasmaCore.Types.ActiveStatus
    switchHeight: Kirigami.Units.gridUnit * 12
    switchWidth: Kirigami.Units.gridUnit * 12
    toolTipMainText: view ? `${shown.city}, ${view.temperature}` : "kairos"
    toolTipSubText: {
        switch (panelState) {
        case "failed":
            return "Could not load the weather";
        case "loading":
            return "Loading the weather";
        case "no-location":
            return "No location";
        default:
            return view.description;
        }
    }
    toolTipTextFormat: Text.PlainText

    compactRepresentation: CompactRepresentation {
        widget: root
    }
    fullRepresentation: FullRepresentation {
        widget: root
    }

    Component.onCompleted: Qt.callLater(resetPlace)
    onExpandedChanged: expanded => {
        if (expanded) {
            refreshIfOlderThan(Weather.MAX_AGE_ON_OPEN);
        }
    }
    // Saving the settings writes them one by one.
    onLocationSettingsChanged: Qt.callLater(resetPlace)

    PositionSource {
        id: positionSource

        onPositionChanged: root.handlePosition()
        onSourceErrorChanged: {
            if (sourceError !== PositionSource.NoError) {
                root.handleNoPosition();
            }
        }
    }

    Timer {
        id: positionTimeout

        interval: 30 * 1000

        onTriggered: root.handleNoPosition()
    }

    Timer {
        id: fetchTimeout

        interval: 30 * 1000

        // Without the name, the weather is still worth showing.
        onTriggered: root.fetched.weather ? root.finishFetch() : root.failFetch(true)
    }

    // Checks the clock instead of waiting for half an hour, because timers stand
    // still while the computer sleeps.
    Timer {
        interval: 60 * 1000
        repeat: true
        running: true

        onTriggered: root.refreshIfOlderThan(Weather.MAX_AGE)
    }
}
