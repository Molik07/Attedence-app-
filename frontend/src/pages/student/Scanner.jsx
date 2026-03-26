import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Html5Qrcode } from 'html5-qrcode';
import { api } from '../../api';
import Layout from '../../components/Layout';

// Canvas-based fallback QR decoder with multiple preprocessing passes
const decodeQRFromImage = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = async () => {
        // Try multiple canvas sizes for better detection
        const sizes = [
          { w: img.width, h: img.height },                           // original
          { w: Math.min(img.width, 1024), h: Math.min(img.height, 1024) }, // capped
          { w: img.width * 2, h: img.height * 2 },                   // upscaled
          { w: 600, h: 600 },                                        // fixed square
        ];

        // Try each size with normal and then high-contrast grayscale
        for (const enhanceContrast of [false, true]) {
          for (const size of sizes) {
            try {
              const canvas = document.createElement('canvas');
              canvas.width = size.w;
              canvas.height = size.h;
              const ctx = canvas.getContext('2d');
              ctx.drawImage(img, 0, 0, size.w, size.h);

              // Apply high-contrast grayscale for better QR detection
              if (enhanceContrast) {
                const imageData = ctx.getImageData(0, 0, size.w, size.h);
                const data = imageData.data;
                for (let i = 0; i < data.length; i += 4) {
                  const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
                  const bw = gray > 128 ? 255 : 0; // threshold to pure B&W
                  data[i] = data[i + 1] = data[i + 2] = bw;
                }
                ctx.putImageData(imageData, 0, 0);
              }

              const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
              const tempFile = new File([blob], 'qr.png', { type: 'image/png' });

              const tempDiv = document.createElement('div');
              tempDiv.id = 'qr-decode-temp-' + Date.now() + Math.random();
              tempDiv.style.cssText = 'position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden;';
              document.body.appendChild(tempDiv);

              try {
                const scanner = new Html5Qrcode(tempDiv.id);
                const decoded = await scanner.scanFile(tempFile, false);
                scanner.clear();
                document.body.removeChild(tempDiv);
                return resolve(decoded);
              } catch (e) {
                document.body.removeChild(tempDiv);
              }
            } catch (e) {
              // try next size
            }
          }
        }
        reject(new Error('QR not found'));
      };
      img.onerror = () => reject(new Error('Failed to load image'));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
};

export default function Scanner() {
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState(null); // { success, message, status }
  const [error, setError] = useState('');
  const [processing, setProcessing] = useState(false);
  const scannerRef = useRef(null);
  const fileInputRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    return () => {
      stopScanner();
    };
  }, []);

  const startScanner = async () => {
    setError('');
    setResult(null);
    setScanning(true);

    try {
      const scanner = new Html5Qrcode('qr-reader');
      scannerRef.current = scanner;

      await scanner.start(
        { facingMode: 'environment' },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
          aspectRatio: 1.0,
        },
        onScanSuccess,
        () => { } // Ignore scan errors (no QR found frame)
      );
    } catch (err) {
      setScanning(false);
      if (err.toString().includes('NotAllowedError')) {
        setError('Camera access denied. Please allow camera access to scan QR codes.');
      } else {
        setError('Failed to start camera. Please ensure your device has a camera.');
      }
    }
  };

  const stopScanner = async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
        scannerRef.current.clear();
      } catch (e) {
        // Scanner may already be stopped
      }
      scannerRef.current = null;
    }
    setScanning(false);
  };

  const onScanSuccess = async (decodedText) => {
    if (processing) return;
    setProcessing(true);

    await stopScanner();

    try {
      // Get student's GPS
      const position = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0,
        });
      });

      const { latitude, longitude } = position.coords;

      const data = await api.markAttendance(decodedText, latitude, longitude);

      setResult({
        success: true,
        message: data.message,
        status: data.status,
        distance: data.distance,
      });
    } catch (err) {
      if (err.code === 1) {
        setResult({
          success: false,
          message: 'Location access denied. Please enable GPS to mark attendance.',
        });
      } else if (err.code === 2 || err.code === 3) {
        setResult({
          success: false,
          message: 'Unable to determine your location. Please try again in an open area.',
        });
      } else {
        setResult({
          success: false,
          message: err.error || 'Failed to mark attendance. Please try again.',
          code: err.code,
        });
      }
    } finally {
      setProcessing(false);
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || processing) return;

    setError('');
    setResult(null);
    setProcessing(true);

    // Stop live camera if it's running
    await stopScanner();

    try {
      const scanner = new Html5Qrcode('qr-reader-hidden');
      const decoded = await scanner.scanFile(file, /* showImage */ false);
      scanner.clear();
      await onScanSuccess(decoded);
    } catch (err) {
      // Fallback: try decoding via canvas manually for better detection
      try {
        const decoded = await decodeQRFromImage(file);
        await onScanSuccess(decoded);
      } catch (err2) {
        setProcessing(false);
        setError('Could not detect a QR code in this image. Try using the live camera scanner for best results, or upload a clearer, well-lit photo.');
      }
    }

    // Reset file input so the same file can be re-selected
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <Layout>
      <div className="mb-6">
        <h2 className="text-2xl font-semibold text-dk-text tracking-tight">
          Scan QR Code
        </h2>
        <p className="text-sm text-dk-muted mt-0.5">
          Point your camera at the attendance QR code
        </p>
      </div>

      {/* Off-screen element used by html5-qrcode scanFile (must be rendered, not display:none) */}
      <div id="qr-reader-hidden" className="absolute -left-[9999px] w-0 h-0 overflow-hidden" />

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleImageUpload}
        className="hidden"
      />

      {error && (
        <div className="bg-red-500/10 text-red-400 text-sm px-4 py-3 rounded-apple border border-red-500/20 mb-4">
          {error}
        </div>
      )}

      {/* Result display */}
      {result && (
        <div className={`mb-6 p-5 rounded-apple-lg border ${result.success
          ? 'bg-green-500/10 border-green-500/20'
          : 'bg-red-500/10 border-red-500/20'
          }`}>
          <div className="flex items-start gap-3">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${result.success ? 'bg-green-500/20' : 'bg-red-500/20'
              }`}>
              {result.success ? (
                <svg className="w-5 h-5 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              ) : (
                <svg className="w-5 h-5 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              )}
            </div>
            <div>
              <p className={`text-sm font-medium ${result.success ? 'text-green-300' : 'text-red-300'}`}>
                {result.success ? 'Success' : 'Failed'}
              </p>
              <p className={`text-sm mt-0.5 ${result.success ? 'text-green-400' : 'text-red-400'}`}>
                {result.message}
              </p>
              {result.status && (
                <p className="text-xs text-dk-muted mt-2">
                  Status: <span className="font-medium capitalize">{result.status}</span>
                  {result.distance !== undefined && ` · Distance: ${result.distance}m`}
                </p>
              )}
            </div>
          </div>

          <div className="mt-4 flex gap-2">
            <button
              onClick={() => { setResult(null); startScanner(); }}
              className="flex-1 h-11 text-sm font-medium text-apple-blue bg-dk-card border border-dk-border rounded-apple hover:bg-dk-elevated transition-colors duration-150"
            >
              Scan Again
            </button>
            <button
              onClick={() => navigate('/student')}
              className="flex-1 h-11 text-sm font-medium text-dk-text-secondary bg-dk-card border border-dk-border rounded-apple hover:bg-dk-elevated transition-colors duration-150"
            >
              Back to Home
            </button>
          </div>
        </div>
      )}

      {/* Scanner viewport */}
      {!result && (
        <>
          <div className="bg-dk-card rounded-apple-lg border border-dk-border overflow-hidden mb-6">
            <div
              id="qr-reader"
              className="w-full"
              style={{ minHeight: scanning ? 300 : 0 }}
            />

            {!scanning && (
              <div className="flex flex-col items-center justify-center py-16 px-6">
                <div className="w-16 h-16 bg-dk-border rounded-2xl flex items-center justify-center mb-4">
                  <svg className="w-8 h-8 text-dk-subtle" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0zM18.75 10.5h.008v.008h-.008V10.5z" />
                  </svg>
                </div>
                <p className="text-sm text-dk-muted text-center">
                  Tap the button below to start scanning
                </p>
              </div>
            )}
          </div>

          <div className="space-y-3">
            {!scanning ? (
              <button
                onClick={startScanner}
                className="w-full h-12 bg-apple-blue text-white text-base font-medium rounded-apple hover:bg-blue-600 active:bg-blue-700 transition-colors duration-150"
              >
                Start Camera
              </button>
            ) : (
              <button
                onClick={stopScanner}
                className="w-full h-12 bg-dk-elevated text-white text-base font-medium rounded-apple hover:bg-dk-border transition-colors duration-150"
              >
                Stop Camera
              </button>
            )}

            {!scanning && (
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={processing}
                className="w-full h-12 bg-dk-card text-dk-text border border-dk-border text-base font-medium rounded-apple hover:bg-dk-elevated disabled:opacity-50 transition-colors duration-150 flex items-center justify-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
                </svg>
                Upload QR Image
              </button>
            )}
          </div>

          {processing && (
            <div className="mt-4 flex items-center justify-center gap-2 text-sm text-dk-muted">
              <div className="w-4 h-4 border-2 border-dk-border border-t-apple-blue rounded-full animate-spin" />
              Verifying attendance...
            </div>
          )}
        </>
      )}
    </Layout>
  );
}
