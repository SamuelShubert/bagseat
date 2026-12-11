import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';

const FORMATS = [
  Html5QrcodeSupportedFormats.EAN_13,
  Html5QrcodeSupportedFormats.EAN_8,
  Html5QrcodeSupportedFormats.UPC_A,
  Html5QrcodeSupportedFormats.UPC_E,
];

let counter = 0;

// Live camera view that calls onDetected(barcode) once, for the first product barcode it sees.
export default function BarcodeScanner({ onDetected }) {
  const hostRef = useRef(null);
  const detectedRef = useRef(onDetected);
  const [error, setError] = useState(null);

  detectedRef.current = onDetected;

  useEffect(() => {
    // A fresh element per start, so a scanner that is still stopping (React StrictMode runs
    // effects twice in development) can't remove the video of the next one.
    const element = document.createElement('div');
    element.id = `barcode-scanner-${++counter}`;
    element.className = 'scanner-video';
    hostRef.current.appendChild(element);

    const scanner = new Html5Qrcode(element.id, {
      formatsToSupport: FORMATS,
      verbose: false,
      // Uses the phone's built-in barcode reader where the browser has one (faster), else ZXing.
      experimentalFeatures: { useBarCodeDetectorIfSupported: true },
    });
    let active = true;
    let found = false;

    const started = scanner
      .start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: (width, height) => ({ width: Math.min(280, width * 0.85), height: Math.min(150, height * 0.5) }) },
        (text) => {
          if (found || !active) return;
          found = true;
          if (navigator.vibrate) navigator.vibrate(40);
          detectedRef.current(text);
        },
        () => {},
      )
      .catch((err) => {
        if (!active) return;
        const message = String(err?.message ?? err);
        if (/permission|notallowed/i.test(message)) {
          setError('Camera access was denied. Allow the camera for this app in your phone settings, or type the barcode below.');
        } else {
          setError('The camera could not start. You can type the barcode below.');
        }
      });

    return () => {
      active = false;
      started
        .then(() => (scanner.isScanning ? scanner.stop() : null))
        .catch(() => {})
        .finally(() => {
          try {
            scanner.clear();
          } catch {
            // Already cleared.
          }
          element.remove();
        });
    };
  }, []);

  return (
    <div className="scanner">
      <div ref={hostRef} className="scanner-host" />
      {error ? <p className="scanner-error">{error}</p> : <p className="muted small center">Point the camera at the barcode</p>}
    </div>
  );
}
