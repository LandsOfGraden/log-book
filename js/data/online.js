/* The online service behind live sessions (Firebase Realtime Database). */

/* The web app settings from the Firebase console. They are public by design; the access rules in firebase-rules.json are what
   protect the data. Sessions are off while this is null. */
var FIREBASE = {
  apiKey: 'AIzaSyAzMWP3u2rM09AjR56A9OLb1yR9WyyrZI4',
  authDomain: 'lands-of-graden.firebaseapp.com',
  databaseURL: 'https://lands-of-graden-default-rtdb.firebaseio.com',
  projectId: 'lands-of-graden',
  appId: '1:838287090293:web:b8cf4fe794966442a08e3c'
};
var FIREBASE_LIB = 'https://www.gstatic.com/firebasejs/12.7.0/firebase-';

/* A session code is one of these words and four digits, such as WOLF-4821. */
var CODE_WORDS = ['WOLF', 'BEAR', 'HAWK', 'STAG', 'LION', 'CROW', 'BOAR', 'LYNX', 'DRAKE', 'RAVEN', 'VIPER', 'EMBER', 'FROST', 'STORM', 'STONE', 'THORN', 'FLAME', 'RIVER', 'AETHER', 'SHARD', 'CREST', 'CROWN', 'RELIC', 'TOWER', 'SWORD', 'SPEAR', 'ARROW', 'BLADE', 'QUEST', 'TOME'];
