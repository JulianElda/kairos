pragma ComponentBehavior: Bound

import QtQuick
import QtQuick.Controls as QQC2
import QtQuick.Layouts
import org.kde.kcmutils as KCM
import org.kde.kirigami as Kirigami

import "../code/requests.mjs" as Requests
import "../code/weather.mjs" as Weather

KCM.SimpleKCM {
    id: page

    // Plasma loads and saves the settings through these names.
    property bool cfg_automaticLocation
    property bool cfg_automaticLocationDefault
    property real cfg_cityLatitude
    property real cfg_cityLatitudeDefault
    property real cfg_cityLongitude
    property real cfg_cityLongitudeDefault
    property string cfg_cityName
    property string cfg_cityNameDefault

    property var cities: []
    property string message: ""
    // An answer to an earlier search is dropped.
    property int searchNumber: 0

    function search() {
        const number = ++searchNumber;
        const name = searchField.text.trim();
        cities = [];
        message = "";
        // Open-Meteo finds nothing for a single character.
        if (name.length < 2) {
            return;
        }

        Requests.requestJson(Weather.getCitySearchUrl(name), body => {
            if (number !== searchNumber) {
                return;
            }
            cities = body?.results ?? [];
            if (!body) {
                message = "The search failed. Check the connection and try again.";
            } else if (cities.length === 0) {
                message = "No city found.";
            }
        });
    }

    Kirigami.FormLayout {
        QQC2.RadioButton {
            Kirigami.FormData.label: "Location:"
            checked: page.cfg_automaticLocation
            text: "Automatic"

            onToggled: page.cfg_automaticLocation = checked
        }

        QQC2.RadioButton {
            id: cityButton

            checked: !page.cfg_automaticLocation
            text: page.cfg_cityName ? `City: ${page.cfg_cityName}` : "City"

            onToggled: page.cfg_automaticLocation = !checked
        }

        Kirigami.SearchField {
            id: searchField

            Kirigami.FormData.label: "Find a city:"
            autoAccept: false
            enabled: cityButton.checked

            onAccepted: page.search()
            onTextChanged: searchDelay.restart()

            Timer {
                id: searchDelay

                interval: 500

                onTriggered: page.search()
            }
        }

        ColumnLayout {
            enabled: cityButton.checked
            spacing: 0

            QQC2.Label {
                text: page.message
                textFormat: Text.PlainText
                visible: text !== ""
            }

            Repeater {
                model: page.cities

                QQC2.ItemDelegate {
                    required property var modelData

                    Layout.fillWidth: true
                    highlighted: page.cfg_cityLatitude === modelData.latitude && page.cfg_cityLongitude === modelData.longitude
                    text: [modelData.name, modelData.admin1, modelData.country].filter(Boolean).join(", ")

                    onClicked: {
                        page.cfg_cityName = modelData.name;
                        page.cfg_cityLatitude = modelData.latitude;
                        page.cfg_cityLongitude = modelData.longitude;
                    }
                }
            }
        }

        // Both licences ask for a credit with a link.
        QQC2.Label {
            Kirigami.FormData.label: "Data:"
            text: '<a href="https://open-meteo.com/">Weather data by Open-Meteo.com</a><br><a href="https://www.openstreetmap.org/copyright">Place names © OpenStreetMap contributors</a>'
            textFormat: Text.StyledText

            onLinkActivated: link => Qt.openUrlExternally(link)
        }
    }
}
