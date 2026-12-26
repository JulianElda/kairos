import QtQuick
import QtQuick.Layouts
import org.kde.kirigami as Kirigami
import org.kde.plasma.components as PlasmaComponents
import org.kde.plasma.extras as PlasmaExtras
import org.kde.plasma.plasmoid

PlasmaExtras.Representation {
    id: panel

    required property var widget
    readonly property var view: widget.view
    readonly property string updatedAt: Qt.formatTime(new Date(widget.lastFetch.fetchedAt ?? 0), "HH:mm")

    Layout.minimumHeight: Kirigami.Units.gridUnit * 18
    Layout.minimumWidth: Kirigami.Units.gridUnit * 20
    Layout.preferredHeight: Kirigami.Units.gridUnit * 20
    Layout.preferredWidth: Kirigami.Units.gridUnit * 22
    collapseMarginsHint: true

    contentItem: Item {
        PlasmaComponents.BusyIndicator {
            anchors.centerIn: parent
            visible: panel.widget.panelState === "loading"
        }

        ColumnLayout {
            anchors.centerIn: parent
            spacing: Kirigami.Units.largeSpacing
            visible: panel.widget.panelState === "no-location" || panel.widget.panelState === "failed"
            width: parent.width - Kirigami.Units.gridUnit * 4

            PlasmaExtras.PlaceholderMessage {
                readonly property bool isPlaceMissing: panel.widget.panelState === "no-location"

                Layout.fillWidth: true
                explanation: {
                    if (!isPlaceMissing) {
                        return "It tries again by itself.";
                    }
                    return panel.widget.isAutomatic ? "Your location could not be found. You can choose a city instead." : "Choose a city in the settings.";
                }
                iconName: isPlaceMissing ? "mark-location" : "network-disconnect"
                text: isPlaceMissing ? "No location" : "Could not load the weather"
            }

            PlasmaComponents.Button {
                Layout.alignment: Qt.AlignHCenter
                icon.name: "configure"
                text: "Choose a city…"
                visible: panel.widget.panelState === "no-location"

                onClicked: Plasmoid.internalAction("configure").trigger()
            }

            PlasmaComponents.Button {
                Layout.alignment: Qt.AlignHCenter
                enabled: !panel.widget.isFetching
                icon.name: "view-refresh"
                text: "Try again"
                visible: panel.widget.panelState === "failed" || panel.widget.isAutomatic

                onClicked: panel.widget.refresh()
            }
        }

        ColumnLayout {
            anchors.fill: parent
            anchors.margins: Kirigami.Units.largeSpacing
            spacing: Kirigami.Units.largeSpacing
            visible: panel.widget.panelState === "weather"

            Item {
                Layout.fillHeight: true
            }

            RowLayout {
                Layout.alignment: Qt.AlignHCenter
                spacing: Kirigami.Units.gridUnit

                ColumnLayout {
                    spacing: 0

                    Kirigami.Heading {
                        Layout.alignment: Qt.AlignRight
                        Layout.maximumWidth: panel.width / 2
                        horizontalAlignment: Text.AlignRight
                        level: 1
                        maximumLineCount: 2
                        text: panel.widget.shown?.city ?? ""
                        textFormat: Text.PlainText
                        wrapMode: Text.Wrap
                    }

                    PlasmaComponents.Label {
                        Layout.alignment: Qt.AlignRight
                        font.pointSize: Kirigami.Theme.defaultFont.pointSize * 2.5
                        text: panel.view?.temperature ?? ""
                        textFormat: Text.PlainText
                    }
                }

                ColumnLayout {
                    spacing: 0

                    WeatherIcon {
                        Layout.alignment: Qt.AlignHCenter
                        Layout.preferredHeight: Kirigami.Units.iconSizes.huge
                        Layout.preferredWidth: Kirigami.Units.iconSizes.huge
                        name: panel.view?.iconName
                    }

                    PlasmaComponents.Label {
                        Layout.alignment: Qt.AlignHCenter
                        Layout.maximumWidth: panel.width / 3
                        horizontalAlignment: Text.AlignHCenter
                        text: panel.view?.description ?? ""
                        textFormat: Text.PlainText
                        visible: text !== ""
                        wrapMode: Text.Wrap
                    }
                }
            }

            PlasmaComponents.Label {
                Layout.alignment: Qt.AlignHCenter
                text: `Low ${panel.view?.low} · High ${panel.view?.high}`
                textFormat: Text.PlainText
            }

            PlasmaComponents.Label {
                Layout.alignment: Qt.AlignHCenter
                color: Kirigami.Theme.neutralTextColor
                font: Kirigami.Theme.smallFont
                text: `Refresh failed, last updated at ${panel.updatedAt}`
                textFormat: Text.PlainText
                visible: panel.widget.lastFetch.failedAt !== undefined
            }

            Kirigami.Separator {
                Layout.fillWidth: true
            }

            GridLayout {
                Layout.fillWidth: true
                columnSpacing: Kirigami.Units.gridUnit * 2
                columns: 2
                rowSpacing: Kirigami.Units.smallSpacing
                uniformCellWidths: true

                DetailItem {
                    label: "Feels like"
                    value: panel.view?.apparentTemperature ?? ""
                }

                DetailItem {
                    label: "Relative humidity"
                    value: panel.view?.humidity ?? ""
                }

                DetailItem {
                    label: "UV"
                    value: panel.view?.uvIndex ?? ""
                }

                DetailItem {
                    direction: panel.view?.windDirection
                    label: "Wind"
                    value: panel.view?.windSpeed ?? ""
                }
            }

            Kirigami.Separator {
                Layout.fillWidth: true
                visible: hours.count > 0
            }

            RowLayout {
                Layout.fillWidth: true
                spacing: 0

                Repeater {
                    id: hours

                    model: panel.view?.hours ?? []

                    ColumnLayout {
                        id: hour

                        required property var modelData

                        Layout.fillWidth: true
                        Layout.preferredWidth: 1
                        spacing: Kirigami.Units.smallSpacing

                        PlasmaComponents.Label {
                            Layout.fillWidth: true
                            horizontalAlignment: Text.AlignHCenter
                            text: hour.modelData.time
                            textFormat: Text.PlainText
                        }

                        WeatherIcon {
                            Layout.alignment: Qt.AlignHCenter
                            Layout.preferredHeight: Kirigami.Units.iconSizes.large
                            Layout.preferredWidth: Kirigami.Units.iconSizes.large
                            name: hour.modelData.iconName
                        }

                        PlasmaComponents.Label {
                            Layout.fillWidth: true
                            horizontalAlignment: Text.AlignHCenter
                            text: hour.modelData.temperature
                            textFormat: Text.PlainText
                        }
                    }
                }
            }

            Item {
                Layout.fillHeight: true
            }
        }

        // Last, so that it stays above the weather and gets the clicks.
        PlasmaComponents.ToolButton {
            anchors.right: parent.right
            anchors.top: parent.top
            display: PlasmaComponents.AbstractButton.IconOnly
            enabled: !panel.widget.isFetching
            icon.name: "view-refresh"
            text: "Refresh"
            visible: panel.widget.panelState === "weather"

            onClicked: panel.widget.refresh()

            PlasmaComponents.ToolTip {
                text: `Refresh (updated at ${panel.updatedAt})`
            }
        }
    }
}
