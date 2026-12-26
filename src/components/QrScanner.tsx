import React, { useEffect, useRef, useState, useCallback } from 'react';
import jsQR from 'jsqr';
import {
  Camera,
  CameraOff,
  Upload,
  RefreshCw,
  Search,
  CheckCircle2,
  Sparkles,
  Zap,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Student } from '../types';

interface QrScannerProps {
  onScan: (payload: string, method: 'QR_CAMERA' | 'QR_IMAGE' | 'QUICK_SCAN' | 'MANUAL') => void;
  students: Student[];
  presentStudentIds?: Set<string>;
  isTamil: boolean;
  voiceEnabled?: boolean;
  onToggleVoice?: () => void;
}

export const QrScanner: React.FC<QrScannerProps> = ({
  onScan,
  students,
  presentStudentIds,
  isTamil,
  voiceEnabled = true,
  onToggleVoice,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [manualInput, setManualInput] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [lastScannedCode, setLastScannedCode] = useState<string | null>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const animationFrameId = useRef<number | null>(null);
  const scanLockRef = useRef<boolean>(false);

  // Stop camera stream cleanly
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

  // Frame scanning loop
  const scanFrame = useCallback(() => {
    if (!videoRef.current || !canvasRef.current || !isCameraActive) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d', { willReadFrequently: true });

    if (video.readyState === video.HAVE_ENOUGH_DATA && context) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      context.drawImage(video, 0, 0, canvas.width, canvas.height);

      const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: 'dontInvert',
      });

      if (code && code.data && !scanLockRef.current) {
        scanLockRef.current = true;
        setLastScannedCode(code.data);
        onScan(code.data, 'QR_CAMERA');

        // Lock for 2.5s to avoid duplicate jitter
        setTimeout(() => {
          scanLockRef.current = false;
        }, 2500);
      }
    }

    animationFrameId.current = requestAnimationFrame(scanFrame);
  }, [isCameraActive, onScan]);

  // Start camera
  const startCamera = useCallback(async () => {
    setCameraError(null);
    stopCamera();

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(
        isTamil
          ? 'உங்கள் உலாவியில் கேமரா வசதி ஆதரிக்கப்படவில்லை.'
          : 'Camera API is not supported in this browser.'
      );
      return;
    }

    try {
      const constraints: MediaStreamConstraints = {
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', 'true');
        await videoRef.current.play();
        setIsCameraActive(true);
      }
    } catch (err: unknown) {
      console.warn('Camera access issue:', err);
      const message =
        err instanceof Error ? err.message : 'Camera permission denied or camera unavailable';
      setCameraError(
        isTamil
          ? `கேமரா இயக்க இயலவில்லை (${message}). நீங்கள் கீழேயுள்ள மாதிரி ஐடி கார்டுகளை அல்லது புகைப்பட பதிவேற்றத்தை பயன்படுத்தலாம்.`
          : `Unable to access camera (${message}). You can use ID Card quick scan or upload image.`
      );
      setIsCameraActive(false);
    }
  }, [facingMode, isTamil, stopCamera]);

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

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  // Handle uploaded ID card image
  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsProcessing(true);
    const reader = new FileReader();

    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setIsProcessing(false);
          return;
        }

        canvas.width = img.width;
        canvas.height = img.height;
        ctx.drawImage(img, 0, 0, img.width, img.height);

        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imgData.data, imgData.width, imgData.height, {
          inversionAttempts: 'dontInvert',
        });

        setIsProcessing(false);
        if (code && code.data) {
          setLastScannedCode(code.data);
          onScan(code.data, 'QR_IMAGE');
        } else {
          alert(
            isTamil
              ? 'பதிவேற்றிய படத்தில் க்யூஆர் கோடு கண்டறியப்படவில்லை. தயவுசெய்து தெளிவான படத்தை பதிவேற்றவும்.'
              : 'No QR code detected in the uploaded image. Please try a clearer picture.'
          );
        }
      };
      img.src = e.target?.result as string;
    };

    reader.readAsDataURL(file);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Manual roll number submission
  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualInput.trim()) return;
    onScan(manualInput.trim(), 'MANUAL');
    setManualInput('');
  };

  return (
    <div className="w-full space-y-6">
      {/* Scanner & Viewport Area */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Live Camera Scanner */}
        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Camera className="w-5 h-5 text-emerald-400" />
                <span>{isTamil ? 'நேரலை க்யூஆர் ஸ்கேனர்' : 'Live Camera QR Scanner'}</span>
              </h2>
              <p className="text-xs text-slate-400">
                {isTamil
                  ? 'ஐடி கார்டில் உள்ள க்யூஆர் கோடை கேமராவில் காட்டவும்'
                  : 'Point camera at student ID card QR code'}
              </p>
            </div>

            {/* Camera Controls & Voice Toggle */}
            <div className="flex items-center gap-2">
              {onToggleVoice && (
                <button
                  type="button"
                  onClick={onToggleVoice}
                  title={
                    voiceEnabled
                      ? (isTamil ? 'குரல் அறிவிப்பு: இயக்கத்தில்' : 'Voice Announcement: ON')
                      : (isTamil ? 'குரல் அறிவிப்பு: நிறுத்தப்பட்டது' : 'Voice Announcement: MUTED')
                  }
                  className={`p-2 rounded-lg text-xs flex items-center gap-1 transition-colors border ${
                    voiceEnabled
                      ? 'bg-slate-800 text-emerald-400 border-slate-700 hover:bg-slate-700'
                      : 'bg-slate-800/60 text-slate-500 border-slate-800 hover:text-slate-400'
                  }`}
                >
                  {voiceEnabled ? (
                    <Volume2 className="w-3.5 h-3.5" />
                  ) : (
                    <VolumeX className="w-3.5 h-3.5" />
                  )}
                  <span className="hidden sm:inline">
                    {voiceEnabled
                      ? (isTamil ? 'குரல்' : 'Voice')
                      : (isTamil ? 'மௌனம்' : 'Mute')}
                  </span>
                </button>
              )}

              {isCameraActive ? (
                <>
                  <button
                    onClick={() =>
                      setFacingMode((prev) =>
                        prev === 'environment' ? 'user' : 'environment'
                      )
                    }
                    className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs flex items-center gap-1 transition-colors"
                    title={isTamil ? 'கேமரா மாற்று' : 'Flip Camera'}
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">
                      {isTamil ? 'கேமரா மாற்று' : 'Flip'}
                    </span>
                  </button>
                  <button
                    onClick={stopCamera}
                    className="p-2 bg-rose-950/40 hover:bg-rose-900/60 border border-rose-800/50 text-rose-300 rounded-lg text-xs flex items-center gap-1 transition-colors"
                  >
                    <CameraOff className="w-3.5 h-3.5" />
                    <span>{isTamil ? 'நிறுத்து' : 'Stop'}</span>
                  </button>
                </>
              ) : (
                <button
                  onClick={startCamera}
                  className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors shadow"
                >
                  <Camera className="w-4 h-4" />
                  <span>{isTamil ? 'கேமரா தொடங்கு' : 'Start Camera'}</span>
                </button>
              )}
            </div>
          </div>

          {/* Scanner Viewfinder Box */}
          <div className="relative aspect-4/3 sm:aspect-16/10 w-full bg-slate-950 rounded-xl overflow-hidden border border-slate-800 flex items-center justify-center">
            {/* Video element */}
            <video
              ref={videoRef}
              className={`w-full h-full object-cover ${!isCameraActive ? 'hidden' : 'block'}`}
            />
            {/* Hidden canvas for decoding */}
            <canvas ref={canvasRef} className="hidden" />

            {/* Inactive State or Camera Error */}
            {!isCameraActive && (
              <div className="p-6 text-center max-w-sm space-y-3">
                <div className="w-14 h-14 mx-auto rounded-full bg-slate-800/80 border border-slate-700 flex items-center justify-center text-emerald-400">
                  <Camera className="w-7 h-7" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-200">
                    {isTamil ? 'கேமரா காத்திருப்பில் உள்ளது' : 'Camera is Standby'}
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    {cameraError
                      ? cameraError
                      : isTamil
                      ? 'ஐடி கார்டு ஸ்கேன் செய்ய "கேமரா தொடங்கு" பொத்தானை அழுத்தவும் அல்லது கீழே மாதிரி ஐடி கார்டுகளை கிளிக் செய்யவும்.'
                      : 'Click "Start Camera" to scan live ID cards or click any sample ID card below to test.'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <button
                    onClick={startCamera}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold shadow transition-colors"
                  >
                    {isTamil ? 'கேமரா தொடங்கு' : 'Start Camera'}
                  </button>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{isTamil ? 'படம் பதிவேற்று' : 'Upload Image'}</span>
                  </button>
                </div>
              </div>
            )}

            {/* Target Reticle & Laser when Camera is Active */}
            {isCameraActive && (
              <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                {/* Dark Vignette Overlay */}
                <div className="relative w-64 h-64 sm:w-72 sm:h-72 border-2 border-emerald-500/80 rounded-2xl shadow-[0_0_0_9999px_rgba(0,0,0,0.5)]">
                  {/* Corner Accents */}
                  <div className="absolute -top-1 -left-1 w-6 h-6 border-t-4 border-l-4 border-emerald-400 rounded-tl-lg" />
                  <div className="absolute -top-1 -right-1 w-6 h-6 border-t-4 border-r-4 border-emerald-400 rounded-tr-lg" />
                  <div className="absolute -bottom-1 -left-1 w-6 h-6 border-b-4 border-l-4 border-emerald-400 rounded-bl-lg" />
                  <div className="absolute -bottom-1 -right-1 w-6 h-6 border-b-4 border-r-4 border-emerald-400 rounded-br-lg" />

                  {/* Scanning Laser Line */}
                  <div className="absolute left-2 right-2 h-0.5 bg-emerald-400 shadow-[0_0_12px_#34d399] animate-scan-laser" />

                  <div className="absolute -bottom-8 left-0 right-0 text-center">
                    <span className="text-[11px] font-medium text-emerald-300 bg-slate-900/80 px-2.5 py-1 rounded-full border border-emerald-500/30">
                      {isTamil ? 'க்யூஆர் கோடை மையத்தில் வைக்கவும்' : 'Align QR Code in Frame'}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Quick upload & manual fallback footer */}
          <div className="mt-4 pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleImageUpload}
              accept="image/*"
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isProcessing}
              className="flex items-center gap-1.5 text-slate-300 hover:text-emerald-400 transition-colors"
            >
              <Upload className="w-4 h-4 text-emerald-400" />
              <span>
                {isProcessing
                  ? (isTamil ? 'ஆராய்கிறது...' : 'Processing...')
                  : (isTamil ? 'ஐடி கார்டு புகைப்படம் பதிவேற்றி ஸ்கேன் செய்' : 'Upload ID card photo with QR')}
              </span>
            </button>

            {lastScannedCode && (
              <span className="text-slate-400 text-[11px]">
                {isTamil ? 'கடைசி ஸ்கேன்' : 'Last Scanned'}:{' '}
                <span className="font-mono text-emerald-400">{lastScannedCode}</span>
              </span>
            )}
          </div>
        </div>

        {/* Right Column: Instant Test Cards & Manual Roll Entry */}
        <div className="lg:col-span-5 space-y-5">
          {/* Manual Roll Number Search Form */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl">
            <h3 className="text-sm font-bold text-white mb-1 flex items-center gap-2">
              <Search className="w-4 h-4 text-emerald-400" />
              <span>{isTamil ? 'நேரடி ரோல் எண் உள்ளீடு' : 'Manual Roll Number Entry'}</span>
            </h3>
            <p className="text-xs text-slate-400 mb-3">
              {isTamil
                ? 'க்யூஆர் கோடு இல்லை என்றால் ரோல் எண்ணை உள்ளிட்டு பிரசென்ட் செய்யலாம்'
                : 'Enter roll number directly if ID card QR is damaged or unavailable'}
            </p>

            <form onSubmit={handleManualSubmit} className="flex gap-2">
              <input
                type="text"
                value={manualInput}
                onChange={(e) => setManualInput(e.target.value)}
                placeholder={isTamil ? 'எ.கா: 2024CS101' : 'e.g. 2024CS101'}
                className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 font-mono uppercase"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold transition-colors shrink-0 flex items-center gap-1"
              >
                <span>{isTamil ? 'பிரசென்ட் செய்' : 'Mark Present'}</span>
              </button>
            </form>
          </div>

          {/* Quick Click-to-Scan Sample ID Cards for Instant Testing */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Zap className="w-4 h-4 text-amber-400" />
                  <span>
                    {isTamil ? 'மாதிரி ஐடி கார்டுகள் (ஒரே கிளிக்கில் ஸ்கேன்)' : 'Sample Student ID Cards (Quick Scan)'}
                  </span>
                </h3>
                <p className="text-[11px] text-slate-400">
                  {isTamil
                    ? 'கேமரா இல்லாமலேயே சோதனை செய்ய ஏதேனும் ஒரு மாணவரை கிளிக் செய்யவும்'
                    : 'Click any student to test single or repeat scan behavior instantly'}
                </p>
              </div>
            </div>

            <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
              {students.slice(0, 4).map((student) => {
                const isMarked = presentStudentIds?.has(student.id);
                return (
                  <div
                    key={student.id}
                    className={`border rounded-xl p-3 flex items-center justify-between gap-3 transition-colors ${
                      isMarked
                        ? 'bg-emerald-950/20 border-emerald-500/40'
                        : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={student.photoUrl}
                        alt={student.nameEn}
                        referrerPolicy="no-referrer"
                        className="w-11 h-11 rounded-lg object-cover border border-slate-700 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-white truncate flex items-center gap-1.5">
                          <span>{isTamil ? student.name : student.nameEn}</span>
                          {isMarked && (
                            <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                              PRESENT
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] font-mono text-emerald-400 font-medium">
                          {student.rollNo}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate">
                          {isTamil ? student.departmentTa : student.department}
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => onScan(student.rollNo, 'QUICK_SCAN')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all shrink-0 flex items-center gap-1.5 border shadow-sm ${
                        isMarked
                          ? 'bg-amber-500/20 text-amber-300 border-amber-500/50 hover:bg-amber-500/30'
                          : 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-500'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>
                        {isMarked
                          ? (isTamil ? 'மறுமுறை ஸ்கேன் (படம் & பெயர்)' : 'Next Scan (Name & Photo)')
                          : (isTamil ? '1வது ஸ்கேன் (ரோல் எண்)' : '1st Scan (Roll No)')}
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
