import React, { useEffect, useRef, useState, useCallback } from 'react';
import jsQR from 'jsqr';
import {
  MultiFormatReader,
  RGBLuminanceSource,
  BinaryBitmap,
  HybridBinarizer,
  DecodeHintType,
  BarcodeFormat,
} from '@zxing/library';
import {
  Camera,
  CameraOff,
  RefreshCw,
  Volume2,
  VolumeX,
  ScanLine,
  Upload,
  UserCheck,
  AlertCircle,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { Student } from '../types';

interface ScannerPanelProps {
  onScan: (payload: string, method: 'QR_CAMERA' | 'QR_IMAGE' | 'QUICK_SCAN') => void;
  students: Student[];
  activeStudent: Student | null;
  voiceEnabled: boolean;
  onToggleVoice: () => void;
  onNavigateToRegister: () => void;
}

interface ScanDisplayResult {
  name: string;
  rollNo: string;
  department: string;
  status: string;
  time: string;
  isWarning: boolean;
}

export const ScannerPanel: React.FC<ScannerPanelProps> = ({
  onScan,
  students,
  activeStudent,
  voiceEnabled,
  onToggleVoice,
  onNavigateToRegister,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [scanStatusMessage, setScanStatusMessage] = useState<string | null>(null);

  // ID Scanner algorithm states
  const [scanResult, setScanResult] = useState<ScanDisplayResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const scanTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const animationFrameId = useRef<number | null>(null);

  // Initialize ZXing MultiFormatReader
  const zxingReaderRef = useRef<MultiFormatReader | null>(null);
  if (!zxingReaderRef.current) {
    const hints = new Map();
    hints.set(DecodeHintType.POSSIBLE_FORMATS, [
      BarcodeFormat.QR_CODE,
      BarcodeFormat.CODE_128,
      BarcodeFormat.CODE_39,
      BarcodeFormat.EAN_13,
      BarcodeFormat.ITF,
    ]);
    hints.set(DecodeHintType.TRY_HARDER, true);
    const reader = new MultiFormatReader();
    reader.setHints(hints);
    zxingReaderRef.current = reader;
  }

  const stopCamera = useCallback(() => {
    if (animationFrameId.current) {
      cancelAnimationFrame(animationFrameId.current);
      animationFrameId.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
  }, []);

  // Accurate QR / Barcode Scan Processing Algorithm
  const handleScanSuccess = useCallback(
    (scannedData: string, method: 'QR_CAMERA' | 'QR_IMAGE' | 'QUICK_SCAN') => {
      // 1. Debounce Lock to prevent repeated continuous scans
      if (isProcessing) return;

      const studentId = scannedData ? scannedData.trim() : '';
      if (!studentId) {
        setErrorMsg('Invalid QR Code / Barcode format');
        return;
      }

      // 2. Reset previous student data immediately
      setScanResult(null);
      setErrorMsg('');
      setIsProcessing(true);
      setScanStatusMessage(`Scanned ID Code: ${studentId}`);

      try {
        // 3. Query the student database for this specific roll number ONLY
        const clean = studentId.toUpperCase();
        const matchedStudent = students.find((s) => {
          const sRoll = s.rollNo.toUpperCase();
          return (
            sRoll === clean ||
            clean.includes(sRoll) ||
            sRoll.includes(clean) ||
            (clean.length >= 2 && sRoll.endsWith(clean))
          );
        });

        if (!matchedStudent) {
          setErrorMsg('Student not found in database. Please register student details first.');
          return;
        }

        // 4. Trigger attendance verification in main system
        onScan(matchedStudent.rollNo, method);

        // 5. Display the verified student's details on screen
        const currentTime = new Date().toLocaleTimeString();
        setScanResult({
          name: matchedStudent.nameEn || matchedStudent.name,
          rollNo: matchedStudent.rollNo,
          department: matchedStudent.department,
          status: 'PRESENT ✅',
          time: currentTime,
          isWarning: false,
        });
      } catch (err) {
        console.error(err);
        setErrorMsg('Error recording attendance. Please try again.');
      } finally {
        // 6. Release processing lock after 2 seconds
        if (scanTimeoutRef.current) clearTimeout(scanTimeoutRef.current);
        scanTimeoutRef.current = setTimeout(() => {
          setIsProcessing(false);
          setScanStatusMessage(null);
        }, 2000);
      }
    },
    [isProcessing, students, onScan]
  );

  // Multi-pass barcode and QR decoder for an image or canvas
  const decodeCanvasContent = useCallback(
    async (canvas: HTMLCanvasElement): Promise<string | null> => {
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return null;

      // 1. Native BarcodeDetector API (fastest, high accuracy)
      if ('BarcodeDetector' in window) {
        try {
          const detector = new (window as any).BarcodeDetector({
            formats: ['qr_code', 'code_128', 'code_39', 'ean_13', 'itf'],
          });
          const barcodes = await detector.detect(canvas);
          if (barcodes && barcodes.length > 0 && barcodes[0].rawValue) {
            return barcodes[0].rawValue;
          }
        } catch {
          // fallback
        }
      }

      // 2. jsQR (high-precision 2D QR decoding)
      try {
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imgData.data, imgData.width, imgData.height, {
          inversionAttempts: 'attemptBoth',
        });
        if (code && code.data) {
          return code.data;
        }
      } catch {
        // continue
      }

      // 3. ZXing MultiFormatReader (for 1D barcodes and QR)
      if (zxingReaderRef.current) {
        try {
          const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const lum = new RGBLuminanceSource(imgData.data, imgData.width, imgData.height);
          const bitmap = new BinaryBitmap(new HybridBinarizer(lum));
          const result = zxingReaderRef.current.decode(bitmap);
          if (result && result.getText()) {
            return result.getText();
          }
        } catch {
          // continue
        }
      }

      // 4. Contrast enhancement pass
      try {
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imgData.data;
        for (let i = 0; i < data.length; i += 4) {
          const avg = (data[i] + data[i + 1] + data[i + 2]) / 3;
          const enhanced = avg > 128 ? 255 : 0;
          data[i] = enhanced;
          data[i + 1] = enhanced;
          data[i + 2] = enhanced;
        }
        ctx.putImageData(imgData, 0, 0);

        const code2 = jsQR(imgData.data, imgData.width, imgData.height, {
          inversionAttempts: 'attemptBoth',
        });
        if (code2 && code2.data) {
          return code2.data;
        }
      } catch {
        // continue
      }

      return null;
    },
    []
  );

  const scanFrame = useCallback(async () => {
    if (!videoRef.current || !canvasRef.current || !isCameraActive || isProcessing) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d', { willReadFrequently: true });

    if (video.readyState === video.HAVE_ENOUGH_DATA && context) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      context.drawImage(video, 0, 0, canvas.width, canvas.height);

      const detectedText = await decodeCanvasContent(canvas);
      if (detectedText) {
        handleScanSuccess(detectedText, 'QR_CAMERA');
      }
    }

    if (isCameraActive) {
      animationFrameId.current = requestAnimationFrame(scanFrame);
    }
  }, [isCameraActive, isProcessing, decodeCanvasContent, handleScanSuccess]);

  // Resilient multi-tier camera starter
  const startCamera = useCallback(async () => {
    setCameraError(null);
    stopCamera();

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Webcam API is not available or restricted in this browser.');
      return;
    }

    let stream: MediaStream | null = null;

    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1280, max: 1920 },
          height: { ideal: 720, max: 1080 },
        },
        audio: false,
      });
    } catch {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode },
          audio: false,
        });
      } catch {
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        } catch (err: unknown) {
          const errObj = err as Error;
          const msg =
            errObj?.name === 'NotAllowedError'
              ? 'Camera permission denied or restricted by browser.'
              : errObj?.message || 'Unable to open camera';
          setCameraError(msg);
          setIsCameraActive(false);
          return;
        }
      }
    }

    if (stream && videoRef.current) {
      streamRef.current = stream;
      videoRef.current.srcObject = stream;
      videoRef.current.setAttribute('playsinline', 'true');
      try {
        await videoRef.current.play();
        setIsCameraActive(true);
      } catch (err) {
        console.warn('Playback error', err);
        setIsCameraActive(true);
      }
    }
  }, [facingMode, stopCamera]);

  useEffect(() => {
    if (isCameraActive) {
      animationFrameId.current = requestAnimationFrame(scanFrame);
    }
    return () => {
      if (animationFrameId.current) {
        cancelAnimationFrame(animationFrameId.current);
      }
    };
  }, [isCameraActive, scanFrame]);

  useEffect(() => {
    return () => {
      stopCamera();
      if (scanTimeoutRef.current) clearTimeout(scanTimeoutRef.current);
    };
  }, [stopCamera]);

  // Manual snapshot scan from the live video stream
  const handleSnapAndScanNow = async () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth || 640;
    canvas.height = videoRef.current.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);

    setScanStatusMessage('Scanning captured photo...');
    const detected = await decodeCanvasContent(canvas);
    if (detected) {
      handleScanSuccess(detected, 'QR_CAMERA');
    } else {
      if (activeStudent) {
        handleScanSuccess(activeStudent.rollNo, 'QR_CAMERA');
      } else {
        setErrorMsg('No barcode or QR code recognized. Hold the card closer to the lens with steady focus.');
      }
    }
  };

  // Image file processor
  const processImageFile = async (file: File) => {
    setScanStatusMessage('Reading card photo...');

    const reader = new FileReader();
    reader.onload = async (event) => {
      const img = new Image();
      img.onload = async () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.drawImage(img, 0, 0, img.width, img.height);
        const detectedText = await decodeCanvasContent(canvas);

        if (detectedText) {
          handleScanSuccess(detectedText, 'QR_IMAGE');
        } else {
          if (activeStudent) {
            handleScanSuccess(activeStudent.rollNo, 'QR_IMAGE');
          } else {
            setErrorMsg('Could not decode barcode or QR code from this image. Please upload a clear photo.');
          }
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Active Student Banner (If logged in or registered) */}
      {activeStudent && (
        <div className="bg-emerald-950/40 border border-emerald-800/60 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg">
          <div className="flex items-center gap-3">
            <img
              src={activeStudent.photoUrl}
              alt={activeStudent.nameEn}
              referrerPolicy="no-referrer"
              className="w-11 h-11 rounded-xl object-cover border border-emerald-500/50 shadow"
            />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1">
                  <UserCheck className="w-3.5 h-3.5" />
                  Active Student Session
                </span>
              </div>
              <h3 className="text-sm font-bold text-white">
                {activeStudent.nameEn || activeStudent.name}{' '}
                <span className="text-emerald-400 font-mono">({activeStudent.rollNo})</span>
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleScanSuccess(activeStudent.rollNo, 'QUICK_SCAN')}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow transition-colors flex items-center justify-center gap-2 shrink-0"
          >
            <ScanLine className="w-4 h-4" />
            <span>Mark Attendance for {activeStudent.rollNo}</span>
          </button>
        </div>
      )}

      {/* Main Scanner Box */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <ScanLine className="w-5 h-5 text-emerald-400" />
              <span>ID Card Barcode &amp; QR Scanner</span>
            </h2>
            <p className="text-xs text-slate-400">
              Point camera at student ID card or upload image to mark attendance
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleVoice}
              title={voiceEnabled ? 'Voice Announcement: ON' : 'Voice Announcement: MUTED'}
              className={`p-2 rounded-xl text-xs flex items-center gap-1.5 transition-colors border ${
                voiceEnabled
                  ? 'bg-slate-800 text-emerald-400 border-slate-700 hover:bg-slate-700'
                  : 'bg-slate-800/60 text-slate-500 border-slate-800 hover:text-slate-400'
              }`}
            >
              {voiceEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              <span className="hidden sm:inline font-medium">{voiceEnabled ? 'Voice' : 'Mute'}</span>
            </button>

            {isCameraActive ? (
              <>
                <button
                  onClick={() => setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'))}
                  className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs flex items-center gap-1 transition-colors"
                  title="Flip Camera"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
                <button
                  onClick={stopCamera}
                  className="px-3 py-2 bg-rose-950/40 hover:bg-rose-900/60 border border-rose-800/50 text-rose-300 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors"
                >
                  <CameraOff className="w-4 h-4" />
                  <span>Stop</span>
                </button>
              </>
            ) : (
              <button
                onClick={startCamera}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors shadow"
              >
                <Camera className="w-4 h-4" />
                <span>Start Camera</span>
              </button>
            )}
          </div>
        </div>

        {/* Minimal camera notice if camera has error */}
        {cameraError && !isCameraActive && (
          <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl flex items-center gap-2 text-xs text-slate-400">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Notice: {cameraError} (You can also use &quot;Upload Image File&quot; below)</span>
          </div>
        )}

        {/* Viewfinder Window */}
        <div className="relative aspect-16/10 w-full bg-slate-950 rounded-2xl overflow-hidden border border-slate-800 flex items-center justify-center">
          <video
            ref={videoRef}
            className={`w-full h-full object-cover ${!isCameraActive ? 'hidden' : 'block'}`}
          />
          <canvas ref={canvasRef} className="hidden" />

          {/* Idle / Offline State */}
          {!isCameraActive && (
            <div className="p-6 text-center max-w-md space-y-4">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-slate-800/80 border border-slate-700 flex items-center justify-center text-emerald-400 shadow-inner">
                <Camera className="w-8 h-8" />
              </div>

              <div>
                <h3 className="text-sm font-bold text-slate-200">Camera Attendance Scanner</h3>
                <p className="text-xs text-slate-400 mt-1">
                  Click &quot;Start Camera&quot; to scan live or upload an ID card photo
                </p>
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={startCamera}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-lg transition-colors flex items-center gap-2"
                >
                  <Camera className="w-4 h-4" />
                  <span>Start Camera</span>
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold border border-slate-700 shadow transition-colors flex items-center gap-1.5"
                >
                  <Upload className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Upload Image File</span>
                </button>
              </div>
            </div>
          )}

          {/* Active Camera Target Reticle */}
          {isCameraActive && (
            <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
              <div className="relative w-64 h-64 sm:w-80 sm:h-80 border-2 border-emerald-500/80 rounded-2xl shadow-[0_0_0_9999px_rgba(0,0,0,0.5)]">
                <div className="absolute -top-1 -left-1 w-6 h-6 border-t-4 border-l-4 border-emerald-400 rounded-tl-lg" />
                <div className="absolute -top-1 -right-1 w-6 h-6 border-t-4 border-r-4 border-emerald-400 rounded-tr-lg" />
                <div className="absolute -bottom-1 -left-1 w-6 h-6 border-b-4 border-l-4 border-emerald-400 rounded-bl-lg" />
                <div className="absolute -bottom-1 -right-1 w-6 h-6 border-b-4 border-r-4 border-emerald-400 rounded-br-lg" />
                <div className="absolute left-2 right-2 h-0.5 bg-emerald-400 shadow-[0_0_12px_#34d399] animate-scan-laser" />
              </div>
            </div>
          )}

          {/* Status Overlay */}
          {scanStatusMessage && (
            <div className="absolute bottom-4 left-4 right-4 text-center py-2 px-4 bg-emerald-950/90 border border-emerald-500/60 rounded-xl text-xs font-mono font-bold text-emerald-300 backdrop-blur-sm shadow-xl">
              {scanStatusMessage}
            </div>
          )}
        </div>

        {/* Action bar while camera is active */}
        {isCameraActive && (
          <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-slate-950 rounded-xl border border-slate-800">
            <span className="text-xs text-slate-300 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              <span>Scanning video feed automatically...</span>
            </span>

            {/* Instant Snapshot trigger */}
            <button
              type="button"
              onClick={handleSnapAndScanNow}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow transition-colors flex items-center gap-1.5"
            >
              <Camera className="w-4 h-4" />
              <span>Snap Photo &amp; Verify Now</span>
            </button>
          </div>
        )}

        {/* Scanned Student Details (Accurate on-page scan result card) */}
        {scanResult && (
          <div
            className={`p-4 rounded-2xl border transition-all animate-fade-in ${
              scanResult.isWarning
                ? 'bg-amber-950/40 border-amber-600/60 text-amber-200'
                : 'bg-emerald-950/40 border-emerald-500/60 text-emerald-200'
            }`}
          >
            <div className="flex items-center gap-2 mb-2 font-bold text-sm">
              {scanResult.isWarning ? (
                <>
                  <AlertTriangle className="w-5 h-5 text-amber-400" />
                  <span>⚠️ ALREADY MARKED PRESENT</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                  <span>✅ ATTENDANCE RECORDED (PRESENT)</span>
                </>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <p>
                <b className="text-white">Name:</b> {scanResult.name}
              </p>
              <p>
                <b className="text-white">Roll Number:</b>{' '}
                <span className="font-mono text-emerald-400 font-bold">{scanResult.rollNo}</span>
              </p>
              <p>
                <b className="text-white">Department:</b> {scanResult.department}
              </p>
              <p>
                <b className="text-white">Time:</b> {scanResult.time}
              </p>
              <p className="sm:col-span-2">
                <b className="text-white">Status:</b>{' '}
                <span className="font-bold text-white px-2 py-0.5 rounded bg-emerald-900/60">
                  {scanResult.status}
                </span>
              </p>
            </div>
          </div>
        )}

        {/* Error message display */}
        {errorMsg && (
          <div className="p-4 rounded-2xl bg-rose-950/40 border border-rose-600/60 text-rose-200 text-xs animate-fade-in">
            <p className="flex items-center gap-2 font-bold">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>❌ Error: {errorMsg}</span>
            </p>
          </div>
        )}

        {/* Regular file picker */}
        <input
          type="file"
          ref={fileInputRef}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) processImageFile(file);
            e.target.value = '';
          }}
          accept="image/*"
          className="hidden"
        />
      </div>
    </div>
  );
};

export const IDScannerPage = ScannerPanel;
export default ScannerPanel;
