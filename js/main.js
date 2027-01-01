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

/* Keeps a copy of the live site for playing with no connection (sw.js). Not on this computer's own test server, where files change all the time. */
if (location.protocol === 'https:' && navigator.serviceWorker) navigator.serviceWorker.register('sw.js').catch(function () {});
