// Runs in Plasma's QML engine; see weather.mjs for what it cannot do.

// Nominatim asks every application to identify itself.
const USER_AGENT = "kairos-plasma-widget/1.0";

/**
 * Calls `onDone` once, with the parsed body of a successful answer or with
 * undefined, and the HTTP status. The status is 0 when there was no answer.
 * QML's XMLHttpRequest has no timeout, so the caller needs its own.
 *
 * @param {string} url
 * @param {(body: any, status: number) => void} onDone
 */
export function requestJson(url, onDone) {
  const request = new XMLHttpRequest();
  // QML's XMLHttpRequest has no addEventListener.
  // oxlint-disable-next-line unicorn/prefer-add-event-listener
  request.onreadystatechange = () => {
    if (request.readyState === XMLHttpRequest.DONE) {
      onDone(parseBody(request), request.status);
    }
  };
  request.open("GET", url);
  request.setRequestHeader("User-Agent", USER_AGENT);
  request.send();
}

/**
 * @param {XMLHttpRequest} request
 */
function parseBody(request) {
  if (request.status !== 200) {
    return;
  }
  try {
    return JSON.parse(request.responseText);
  } catch (error) {
    console.warn("kairos: the answer is not JSON:", error);
    return;
  }
}
