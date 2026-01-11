/* eslint-disable @typescript-eslint/no-explicit-any */

interface IframePermissionResponse {
  type: 'DEVICE_ORIENTATION_PERMISSION_RESPONSE';
  granted: boolean;
  reason?: string;
}

const SESSION_FLAG = 'tiltPermissionGranted';

export function handleDeviceOrientationPermission(
  iframeRef: React.RefObject<HTMLIFrameElement | null>,
  origin: string,
) {
  const hasDOEvent = typeof DeviceOrientationEvent !== 'undefined';
  const hasReqPermission =
    typeof (DeviceOrientationEvent as any).requestPermission === 'function';

  const canRequestPermission = hasDOEvent && hasReqPermission;

  const iframeWindow = iframeRef.current?.contentWindow;

  //  Check if already granted in parent session
  if (iframeWindow && sessionStorage.getItem(SESSION_FLAG) === 'true') {
    const alreadyGranted: IframePermissionResponse = {
      type: 'DEVICE_ORIENTATION_PERMISSION_RESPONSE',
      granted: true,
    };
    iframeWindow.postMessage(alreadyGranted, origin);

    // Relay orientation data (no need to re-request permission)
    globalThis.window.addEventListener(
      'deviceorientation',
      (evt: DeviceOrientationEvent) => {
        const orientationData = {
          type: 'DEVICE_ORIENTATION_DATA',
          gamma: evt.gamma,
          beta: evt.beta,
          alpha: evt.alpha,
        };
        iframeWindow.postMessage(orientationData, origin);
      },
    );

    return;
  }

  // If permission can't be requested (Android or already allowed)
  if (!canRequestPermission) {
    const warnMsg =
      'Parent: DeviceOrientationEvent.requestPermission not supported or available on this device/browser.';
    console.warn(warnMsg);

    // Not supported or already allowed
    if (!iframeWindow) return;

    const notSupported: IframePermissionResponse = {
      type: 'DEVICE_ORIENTATION_PERMISSION_RESPONSE',
      granted: false,
      reason:
        'DeviceOrientationEvent.requestPermission not supported on parent.',
    };

    iframeWindow.postMessage(notSupported, origin);

    return;
  }

  if (!iframeWindow) {
    console.error('Parent: No iframe window found to send messages to.');
    return;
  }

  // Ask for permission in parent window
  (DeviceOrientationEvent as any)
    .requestPermission()
    .then((response: string) => {
      const granted = response === 'granted';

      // Store session flag if granted for the rest of the tab's session
      if (granted) {
        sessionStorage.setItem(SESSION_FLAG, 'true');
      }

      // Notify iframe permission result
      const permissionResp: IframePermissionResponse = {
        type: 'DEVICE_ORIENTATION_PERMISSION_RESPONSE',
        granted,
      };

      iframeWindow.postMessage(permissionResp, origin);

      if (!granted) return;

      // Relay orientation data to iframe after permission is granted
      globalThis.window.addEventListener(
        'deviceorientation',
        (evt: DeviceOrientationEvent) => {
          const orientationData = {
            type: 'DEVICE_ORIENTATION_DATA',
            gamma: evt.gamma,
            beta: evt.beta,
            alpha: evt.alpha,
          };

          iframeWindow.postMessage(orientationData, origin);
        },
      );
    })
    .catch((error: Error) => {
      const errorMsg =
        'Parent: Error requesting DeviceOrientationEvent permission:';
      console.error(errorMsg, error);

      const permissionResp: IframePermissionResponse = {
        type: 'DEVICE_ORIENTATION_PERMISSION_RESPONSE',
        granted: false,
        reason: error.message || 'Unknown error during permission request.',
      };

      iframeWindow.postMessage(permissionResp, origin);
    });
}
