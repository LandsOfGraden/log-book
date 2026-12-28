/* Starts the app. This file has to load last. */

loadSettings();
applySettings();
resetTray();
renderLog();
buildMenu();
initCharacter();
loadLib();
loadGM();
/* Always open on the main menu, even when the address still points at another page. */
if (location.hash) location.replace('#menu');
route();
sesResume();
