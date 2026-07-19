import './style.css';

import { MixtapeApp } from './mixtape-app';
import { StartOverlay } from './start-overlay';

const container = document.querySelector<HTMLElement>('#app');
if (!container) throw new Error('Missing app container');

const app = new MixtapeApp(container);
// app.enableDebugCameraFlight();
const startOverlay = new StartOverlay(container);
startOverlay.onBegin(() => app.begin());
startOverlay.start();

void app.start().then(() => {
  startOverlay.setReady();
});

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    app.dispose();
    startOverlay.dispose();
  });
}
