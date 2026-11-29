/** Demo entry: both apps on one page, switched with tabs. */
import "../public/js/kiosk/kiosk.js";
import "../public/js/doctor/doctor.js";

const tabs = document.querySelectorAll("[data-tab]");
function open(name) {
  for (const tab of tabs) tab.setAttribute("aria-selected", String(tab.dataset.tab === name));
  document.getElementById("pane-kiosk").hidden = name !== "kiosk";
  document.getElementById("pane-doctor").hidden = name !== "doctor";
}
for (const tab of tabs) tab.addEventListener("click", () => open(tab.dataset.tab));
open(location.hash === "#doctor" ? "doctor" : "kiosk");
