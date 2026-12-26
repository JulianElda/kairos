import QtQuick
import org.kde.plasma.plasmoid

// The system tray forwards its clicks to this MouseArea.
MouseArea {
    id: compact

    required property PlasmoidItem widget
    property bool wasExpanded: false

    hoverEnabled: true

    onClicked: widget.expanded = !wasExpanded
    // The press already closes an open panel, so the click has to know about it.
    onPressed: wasExpanded = widget.expanded

    WeatherIcon {
        active: compact.containsMouse
        anchors.fill: parent
        name: compact.widget.view?.iconName
    }
}
