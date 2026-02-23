/* PermissionBridge — JS build for 3rd-party embedding */

(function () {
  function generateRequestId() {
    return Math.random().toString(36).substring(2, 12);
  }

  class PermissionBridge {
    static listeners = new Map();
    static overlayMap = new Map();
    static deviceOrientationStarted = false;

    static init() {
      window.addEventListener('message', PermissionBridge.handleMessage);
      console.log('Listener initialized');
    }

    // -------------------- message handler --------------------
    static async handleMessage(event) {
      const data = event.data;
      if (!data || typeof data !== 'object') return;

      // ===== REQUEST =====
      if (data.type === 'PERMISSION_REQUEST') {
        const { permission, requestId } = data;

        // bubble UP if not top
        if (window.self !== window.top) {
          window.parent.postMessage(data, '*');
          return;
        }

        let granted = false;
        let reason = '';

        try {
          if (permission === 'device-orientation') {
            const isIOS =
              typeof DeviceOrientationEvent?.requestPermission === 'function';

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
                reject,
              );
            });
            granted = true;
          } else if (permission === 'notifications') {
            granted = (await Notification.requestPermission()) === 'granted';
          }
        } catch (err) {
          granted = false;
          reason = err?.message || 'Permission denied';
        }

        const resp = {
          type: 'PERMISSION_RESPONSE',
          permission,
          requestId,
          granted,
          reason,
        };

        PermissionBridge.broadcastDown(resp, window);

        const callback = PermissionBridge.listeners.get(requestId);
        if (callback) {
          callback(resp);
          PermissionBridge.listeners.delete(requestId);
        }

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
          PermissionBridge.broadcastDown(data, window);
        }
      }

      // ===== DEVICE ORIENTATION DATA =====
      if (data.type === 'DEVICE_ORIENTATION_DATA') {
        PermissionBridge.broadcastDown(data, window);
      }
    }

    // -------------------- public API --------------------
    static request(permission) {
      return new Promise((resolve) => {
        const requestId = generateRequestId();

        PermissionBridge.listeners.set(requestId, resolve);

        const msg = {
          type: 'PERMISSION_REQUEST',
          permission,
          requestId,
        };

        if (window.self === window.top) {
          PermissionBridge.handleMessage({ data: msg });
        } else {
          window.parent.postMessage(msg, '*');
        }
      });
    }

    // iOS overlay permission prompt
    static requestWithOverlay(permission) {
      return new Promise((resolve) => {
        if (PermissionBridge.overlayMap.has(permission)) return resolve(false);

        const overlay = document.createElement('div');

        overlay.style.cssText = `
          position: fixed;
          top:0; left:0;
          width:100%; height:100%;
          background: rgba(0,0,0,0.8);
          color:#fff;
          display:flex;
          justify-content:center;
          align-items:center;
          font-size:18px;
          z-index:9999;
          cursor:pointer;
          text-align:center;
          padding:20px;
        `;

        overlay.innerText = 'Tap to enable device tilt for your game';

        document.body.appendChild(overlay);
        PermissionBridge.overlayMap.set(permission, overlay);

        const onClick = async () => {
          overlay.removeEventListener('click', onClick);
          document.body.removeChild(overlay);
          PermissionBridge.overlayMap.delete(permission);

          try {
            const resp = await DeviceOrientationEvent.requestPermission();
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

    // Forward orientation events
    static forwardDeviceOrientationToIframes() {
      if (PermissionBridge.deviceOrientationStarted) return;
      if (window.self !== window.top) return;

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

    // Broadcast to nested iframes
    static broadcastDown(message, root) {
      if (!root?.document) return;

      const frames = root.document.getElementsByTagName('iframe');

      for (const iframe of Array.from(frames)) {
        iframe.contentWindow?.postMessage(message, '*');
        PermissionBridge.broadcastDown(message, iframe.contentWindow);
      }
    }
  }

  // ✅ AUTO INIT
  PermissionBridge.init();
  window.PermissionBridge = PermissionBridge;
})();
