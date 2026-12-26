import QtQuick
import org.kde.kirigami as Kirigami

// An icon of the web app in the colour of the text around it.
Kirigami.Icon {
    // File name in contents/icons. Undefined shows Plasma's own neutral icon.
    property var name

    color: Kirigami.Theme.textColor
    isMask: true
    source: name ? Qt.resolvedUrl(`../icons/${name}.svg`) : "weather-none-available"
}
