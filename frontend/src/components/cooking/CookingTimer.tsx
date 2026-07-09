"use client";

import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui";

interface CookingTimerProps {
  duration: number; // 초
  onComplete: () => void;
  onClose: () => void;
}

export function CookingTimer({ duration, onComplete, onClose }: CookingTimerProps) {
  const [remaining, setRemaining] = useState(duration);
  const [isPaused, setIsPaused] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (isPaused) return;

    const timer = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          // 알림음
          try {
            audioRef.current?.play();
          } catch (e) {}
          onComplete();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isPaused, onComplete]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  const progress = ((duration - remaining) / duration) * 100;

  return (
    <div className="fixed bottom-4 right-4 bg-gray-800 rounded-xl shadow-2xl p-6 w-72">
      {/* 숨겨진 오디오 */}
      <audio ref={audioRef} src="/timer-alarm.mp3" />

      <div className="flex justify-between items-center mb-4">
        <h3 className="font-bold text-white">⏱️ 타이머</h3>
        <button onClick={onClose} className="text-gray-400 hover:text-white">
          ✕
        </button>
      </div>

      {/* 원형 프로그레스 */}
      <div className="relative w-40 h-40 mx-auto mb-4">
        <svg className="w-full h-full transform -rotate-90">
          <circle
            cx="80"
            cy="80"
            r="70"
            stroke="#374151"
            strokeWidth="8"
            fill="none"
          />
          <circle
            cx="80"
            cy="80"
            r="70"
            stroke="#f97316"
            strokeWidth="8"
            fill="none"
            strokeLinecap="round"
            strokeDasharray={440}
            strokeDashoffset={440 - (440 * progress) / 100}
            className="transition-all duration-1000"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-4xl font-mono font-bold text-white">
            {formatTime(remaining)}
          </span>
        </div>
      </div>

      {/* 컨트롤 */}
      <div className="flex gap-2">
        <Button
          variant="outline"
          onClick={() => setIsPaused(!isPaused)}
          className="flex-1 text-white border-white hover:bg-white/10"
        >
          {isPaused ? "▶️ 재개" : "⏸️ 일시정지"}
        </Button>
        <Button
          variant="outline"
          onClick={() => setRemaining(duration)}
          className="text-white border-white hover:bg-white/10"
        >
          🔄
        </Button>
      </div>
    </div>
  );
}
