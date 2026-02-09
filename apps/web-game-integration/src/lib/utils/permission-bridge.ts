/* eslint-disable @typescript-eslint/no-explicit-any */
export type PermissionType =
  | 'device-orientation'
  | 'camera'
  | 'microphone'
  | 'geolocation'
  | 'notifications';

export interface PermissionRequest {
  type: 'PERMISSION_REQUEST';
  permission: PermissionType;
  requestId: string;
}

export interface PermissionResponse {
  type: 'PERMISSION_RESPONSE';
  permission: PermissionType;
  requestId: string;
  granted: boolean;
  reason?: string;
}

function generateRequestId() {
  return Math.random().toString(36).substring(2, 12);
}

export class PermissionBridge {
  private static listeners: Map<string, (resp: PermissionResponse) => void> =
    new Map();
  private static overlayMap: Map<PermissionType, HTMLDivElement> = new Map();
  private static deviceOrientationStarted = false;

  static init() {
    window.addEventListener('message', PermissionBridge.handleMessage);
  }

  // -------------------- message handler --------------------
  private static async handleMessage(event: MessageEvent) {
    const data = event.data;
    if (!data || typeof data !== 'object') return;

    // ===== REQUEST =====
    if (data.type === 'PERMISSION_REQUEST') {
      const { permission, requestId } = data;

      // If not top, bubble request UP
      if (window.self !== window.top) {
        window.parent.postMessage(data, '*');
        return;
      }

      // Top-level handles permission
      let granted = false;
      let reason = '';

      try {
        if (permission === 'device-orientation') {
          const isIOS =
            typeof (DeviceOrientationEvent as any)?.requestPermission ===
            'function';

          if (isIOS) {
            granted =
              await PermissionBridge.requestWithOverlay('device-orientation');
          } else {
            granted = true;
            PermissionBridge.forwardDeviceOrientationToIframes();
          }
        } else if (permission === 'camera' || permission === 'microphone') {
          const constraints =
            permission === 'camera' ? { video: true } : { audio: true };
          await navigator.mediaDevices.getUserMedia(constraints);
          granted = true;
        } else if (permission === 'geolocation') {
          await new Promise((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(
              () => resolve(true),
              (err) => reject(err),
            );
          });
          granted = true;
        } else if (permission === 'notifications') {
          granted = (await Notification.requestPermission()) === 'granted';
        }
      } catch (err: any) {
        granted = false;
        reason = err?.message || 'Permission denied';
      }

      const resp: PermissionResponse = {
        type: 'PERMISSION_RESPONSE',
        permission,
        requestId,
        granted,
        reason,
      };

      // Broadcast response DOWN recursively to all child frames
      PermissionBridge.broadcastDown(resp, window);

      // Also resolve local listener
      const callback = PermissionBridge.listeners.get(requestId);
      if (callback) {
        callback(resp);
        PermissionBridge.listeners.delete(requestId);
      }

      // Start device orientation forwarding if granted
      if (permission === 'device-orientation' && granted) {
        PermissionBridge.forwardDeviceOrientationToIframes();
      }

      return;
    }

    // ===== RESPONSE =====
    if (data.type === 'PERMISSION_RESPONSE') {
      const callback = PermissionBridge.listeners.get(data.requestId);
      if (callback) {
        callback(data);
        PermissionBridge.listeners.delete(data.requestId);
      } else {
        // Not recognized: forward DOWN to child iframes
        PermissionBridge.broadcastDown(data, window);
      }
    }

    // ===== DEVICE ORIENTATION DATA =====
    if (data.type === 'DEVICE_ORIENTATION_DATA') {
      // Forward DOWN recursively
      PermissionBridge.broadcastDown(data, window);
    }
  }

  // -------------------- public API --------------------
  static request(permission: PermissionType): Promise<PermissionResponse> {
    return new Promise((resolve) => {
      const requestId = generateRequestId();
      PermissionBridge.listeners.set(requestId, resolve);

      const msg: PermissionRequest = {
        type: 'PERMISSION_REQUEST',
        permission,
        requestId,
      };

      if (window.self === window.top) {
        PermissionBridge.handleMessage({ data: msg } as MessageEvent);
      } else {
        window.parent.postMessage(msg, '*');
      }
    });
  }

  /** Shows a full-screen overlay for iOS device-orientation */
  private static requestWithOverlay(permission: PermissionType) {
    return new Promise<boolean>((resolve) => {
      if (PermissionBridge.overlayMap.has(permission))
        return resolve(false);

      const overlay = document.createElement('div');
      overlay.style.cssText = `
        position: fixed;
        top:0; left:0; width:100%; height:100%;
        background: rgba(0,0,0,0.8);
        color: #fff; display:flex;
        justify-content:center; align-items:center;
        font-size:18px; z-index:9999; cursor:pointer;
        text-align:center; padding:20px;
      `;
      overlay.innerText = 'Tap to enable device tilt for your game';
      document.body.appendChild(overlay);
      PermissionBridge.overlayMap.set(permission, overlay);

      const onClick = async () => {
        overlay.removeEventListener('click', onClick);
        document.body.removeChild(overlay);
        PermissionBridge.overlayMap.delete(permission);

        try {
          const resp = await (
            DeviceOrientationEvent as any
          ).requestPermission();
          const granted = resp === 'granted';
          if (granted) PermissionBridge.forwardDeviceOrientationToIframes();
          resolve(granted);
        } catch {
          resolve(false);
        }
      };

      overlay.addEventListener('click', onClick);
    });
  }

  /** Forward DeviceOrientation events to all child iframes */
  private static forwardDeviceOrientationToIframes() {
    if (PermissionBridge.deviceOrientationStarted) return;
    if (window.self !== window.top) return; // Only top-level attaches listener

    PermissionBridge.deviceOrientationStarted = true;

    window.addEventListener('deviceorientation', (evt) => {
      PermissionBridge.broadcastDown(
        {
          type: 'DEVICE_ORIENTATION_DATA',
          gamma: evt.gamma,
          beta: evt.beta,
          alpha: evt.alpha,
        },
        window,
      );
    });
  }

  /** Broadcast message down recursively to all nested iframes */
  private static broadcastDown(message: any, root: Window) {
    const frames = root.document.getElementsByTagName('iframe');
    for (const iframe of Array.from(frames)) {
      iframe.contentWindow?.postMessage(message, '*');
      PermissionBridge.broadcastDown(message, iframe.contentWindow!);
    }
  }
}
