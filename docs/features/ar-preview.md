# 3D and AR Preview

## Where to look

- Model loading, AR handoff, camera fallback, and navigation: [`src/pages/ARView.jsx`](../../src/pages/ARView.jsx)
- AR entry link and portion selection: [`src/pages/DishDetail.jsx`](../../src/pages/DishDetail.jsx)
- “AR Live” menu filtering: [`src/pages/Menu.jsx`](../../src/pages/Menu.jsx)
- AR analytics event: [`src/lib/analytics.js`](../../src/lib/analytics.js)

## Libraries and browser features

- **`@google/model-viewer`** provides the `<model-viewer>` custom element and AR integration.
- **React** manages the download and camera states.
- **React Router** preserves the dish, hotel, menu, table, and portion in navigation.
- Native **Fetch and ReadableStream** download the model into the browser cache and report progress.
- Native **WebXR / Scene Viewer / Quick Look** are used when supported by the device.
- **`navigator.mediaDevices.getUserMedia`** provides the live-camera fallback.

## How it works in plain English

1. The screen loads the dish and chooses the model for the selected portion, falling back to the dish-level model where appropriate.
2. Once a model URL is available, the app downloads it. If the browser exposes download size, the screen reports percentage progress; otherwise progress is approximate.
3. `<model-viewer>` then reads the model from the browser cache. On iPhone it makes the USDZ that Quick Look needs from the `.glb`. Older dishes with only a USDZ open on iPhone; other phones show a message. The app attempts the native AR flow automatically; some browsers require the guest to tap a launch button.
4. Supported devices use WebXR or the platform's Scene Viewer / Quick Look. If AR cannot be activated, the guest can use the in-page camera preview, which requests rear-camera access and overlays the model.
5. Camera tracks are cleaned up when the guest leaves the screen or changes models.
6. An AR analytics event is sent only when AR/camera is actually active, not just because the model downloaded.

## Useful code

The model loader reads the response stream to update the progress display:

```js
const reader = res.body?.getReader();
let received = 0;
while (true) {
  const { done, value } = await reader.read();
  if (done) break;
  received += value.byteLength;
}
```

The `<model-viewer>` element, AR status handling, and camera permission flow are in [`src/pages/ARView.jsx`](../../src/pages/ARView.jsx).

## Business rules to know

- A missing model produces an explanatory screen with links back to the menu or dish.
- The selected portion is carried in the URL so the AR page can load that portion's model.
- The app does not intentionally resize the model at runtime; uploaded model dimensions are expected to be authored correctly.
- Camera permission is requested only when the live camera fallback is used.
