import QtQuick
import QtQuick.Layouts
import org.kde.kirigami as Kirigami
import org.kde.plasma.components as PlasmaComponents

RowLayout {
    id: detail

    required property string label
    required property string value
    // Degrees, for an arrow in front of the value. Undefined shows no arrow.
    property var direction

    Layout.fillWidth: true
    spacing: Kirigami.Units.smallSpacing

    PlasmaComponents.Label {
        Layout.fillWidth: true
        elide: Text.ElideRight
        text: detail.label
        textFormat: Text.PlainText
    }

    PlasmaComponents.Label {
        rotation: detail.direction ?? 0
        text: "↑"
        textFormat: Text.PlainText
        visible: typeof detail.direction === "number"
    }

    PlasmaComponents.Label {
        font.bold: true
        text: detail.value
        textFormat: Text.PlainText
    }
}
