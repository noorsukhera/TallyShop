import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, QrCode, X } from 'lucide-react';
import type { SharedOrderPayload } from '../types';
import { decodeOrderHash } from '../utils/share';

interface ReceiveOrderModalProps {
  onClose: () => void;
  onOrderDecoded: (order: SharedOrderPayload) => void;
}

interface DetectedBarcode {
  rawValue?: string;
}

interface BarcodeDetectorLike {
  detect: (source: ImageBitmapSource) => Promise<DetectedBarcode[]>;
}

type BarcodeDetectorCtor = new (opts?: { formats?: string[] }) => BarcodeDetectorLike;

export const ReceiveOrderModal: React.FC<ReceiveOrderModalProps> = ({
  onClose,
  onOrderDecoded,
}) => {
  const [pasteValue, setPasteValue] = useState('');
  const [error, setError] = useState('');
  const [scanning, setScanning] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const supportsCameraScan =
    typeof window !== 'undefined' &&
    'BarcodeDetector' in window &&
    Boolean(navigator.mediaDevices?.getUserMedia);

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    setScanning(false);
  }, []);

  useEffect(() => stopCamera, [stopCamera]);

  const handleDecodedString = useCallback(
    (raw: string): boolean => {
      const parsed = decodeOrderHash(raw);
      if (!parsed) return false;
      stopCamera();
      onOrderDecoded(parsed);
      return true;
    },
    [onOrderDecoded, stopCamera]
  );

  const startCameraScan = async () => {
    setError('');
    if (!supportsCameraScan) {
      setError('Camera QR scanning is not available in this browser. Paste the order link below or scan with your phone camera.');
      return;
    }
    try {
      const Detector = (window as unknown as { BarcodeDetector: BarcodeDetectorCtor }).BarcodeDetector;
      const detector = new Detector({ formats: ['qr_code'] });
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      setScanning(true);

      const attachAndScan = () => {
        const video = videoRef.current;
        if (!video) {
          rafRef.current = window.requestAnimationFrame(attachAndScan);
          return;
        }
        if (video.srcObject !== stream) {
          video.srcObject = stream;
          void video.play().catch(() => {});
        }

        const tick = async () => {
          if (!streamRef.current) return;
          if (video.readyState >= 2) {
            try {
              const codes = await detector.detect(video);
              for (const code of codes) {
                if (code.rawValue && handleDecodedString(code.rawValue)) {
                  return;
                }
              }
            } catch {
              // Ignore single-frame detection errors
            }
          }
          rafRef.current = window.requestAnimationFrame(tick);
        };
        rafRef.current = window.requestAnimationFrame(tick);
      };

      attachAndScan();
    } catch {
      stopCamera();
      setError('Could not access camera. Allow camera permission or paste the order link below.');
    }
  };

  const handlePasteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!handleDecodedString(pasteValue)) {
      setError('That does not look like a valid TallyShop order link or code.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 p-0 sm:p-4">
      <div className="w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-2xl shadow-xl border border-gray-200 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-gray-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <QrCode className="w-4 h-4 text-[#0F5132]" />
            <h2 className="text-base font-semibold text-gray-900">Receive customer order</h2>
          </div>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            aria-label="Close"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-xs text-gray-600 leading-relaxed">
            Scan the customer’s <strong>Order QR code</strong> (works completely offline) or paste their TallyShop order link to load items directly into a sale &amp; receipt.
          </p>

          {scanning ? (
            <div className="space-y-2.5">
              <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-gray-900 border border-gray-200">
                <video ref={videoRef} playsInline muted className="w-full h-full object-cover" />
                <div className="pointer-events-none absolute inset-8 rounded-2xl border-2 border-white/80" />
              </div>
              <button
                type="button"
                onClick={stopCamera}
                className="w-full min-h-[40px] rounded-xl border border-gray-200 text-xs font-medium text-gray-700 hover:bg-gray-50"
              >
                Stop camera
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={startCameraScan}
              className="w-full inline-flex items-center justify-center gap-2 min-h-[46px] rounded-xl bg-[#0F5132] text-white text-sm font-semibold hover:bg-[#0B3D25]"
            >
              <Camera className="w-4 h-4" />
              {supportsCameraScan ? 'Scan Order QR with camera' : 'Open QR camera scanner'}
            </button>
          )}

          <div className="relative flex items-center py-1">
            <div className="flex-1 border-t border-gray-200" />
            <span className="px-3 text-[11px] font-medium text-gray-400">or paste order link</span>
            <div className="flex-1 border-t border-gray-200" />
          </div>

          <form onSubmit={handlePasteSubmit} className="space-y-2.5">
            <input
              type="text"
              value={pasteValue}
              onChange={(e) => {
                setPasteValue(e.target.value);
                if (error) setError('');
              }}
              placeholder="Paste #order=... link here"
              className="w-full min-h-[42px] px-3 text-xs font-mono border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F5132]/25 focus:border-[#0F5132]"
            />
            <button
              type="submit"
              disabled={!pasteValue.trim()}
              className="w-full min-h-[42px] rounded-xl border border-gray-200 bg-gray-50 text-sm font-medium text-gray-900 hover:bg-gray-100 disabled:opacity-50"
            >
              Load order into New Sale
            </button>
          </form>

          {error && (
            <p className="text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
