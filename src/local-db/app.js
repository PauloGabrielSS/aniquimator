// Substituto local de "firebase/app".
export function initializeApp(config = {}) {
  return { name: "[DEFAULT]", options: config, local: true };
}
export function getApp() {
  return initializeApp();
}
export function getApps() {
  return [getApp()];
}
