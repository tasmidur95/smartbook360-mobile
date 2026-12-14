"use client";

import { useEffect, useRef, useState } from "react";

interface Detector {
  detect: (source: HTMLVideoElement) => Promise<{ rawValue: string }[]>;
}
type DetectorCtor = new (options: { formats: string[] }) => Detector;

/**
 * Camera barcode scanning through the browser's BarcodeDetector. `supported` is false where the browser has none (the typed code
 * field is the fallback). Calls `onCode` once per found code, then keeps looking only after `resume()`.
 */
export function useBarcodeScanner(active: boolean, onCode: (code: string) => void) {
  const video = useRef<HTMLVideoElement>(null);
  const [supported] = useState(() => typeof window !== "undefined" && "BarcodeDetector" in window && !!navigator.mediaDevices);
  const [paused, setPaused] = useState(false);
  const handler = useRef(onCode);
  handler.current = onCode;

  useEffect(() => {
    if (!active || !supported || paused) return;
    let stream: MediaStream | null = null;
    let raf = 0;
    let live = true;
    void (async () => {
      try {
        const Detector = (window as unknown as { BarcodeDetector: DetectorCtor }).BarcodeDetector;
        const detector = new Detector({ formats: ["ean_13", "ean_8", "upc_a", "upc_e", "code_128", "code_39", "qr_code"] });
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
        if (!live || !video.current) return;
        video.current.srcObject = stream;
        await video.current.play();
        const tick = async () => {
          if (!live || !video.current) return;
          try {
            const found = await detector.detect(video.current);
            if (found.length) {
              setPaused(true);
              handler.current(found[0].rawValue);
              return;
            }
          } catch {
            // A frame that can't be read is skipped.
          }
          raf = requestAnimationFrame(tick);
        };
        tick();
      } catch {
        // No camera permission: the typed field still works.
      }
    })();
    return () => {
      live = false;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [active, supported, paused]);

  return { video, supported, resume: () => setPaused(false) };
}
