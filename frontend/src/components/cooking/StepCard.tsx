"use client";

import { useState, useEffect } from "react";
import { StepProgress } from "@/types";
import { Button } from "@/components/ui";

interface StepCardProps {
  step: StepProgress;
  isCurrentStep: boolean;
  onSpeak: () => void;
  onStartTimer: () => void;
  onStartStepTime?: () => Promise<void>;
  onEndStepTime?: () => Promise<void>;
}

export function StepCard({
  step,
  isCurrentStep,
  onSpeak,
  onStartTimer,
  onStartStepTime,
  onEndStepTime,
}: StepCardProps) {
  // 타이머 시간이 있는지 체크
  const hasTimer = /\d+분/.test(step.step.description);

  // 시간 측정 상태
  const [isTimeMeasuring, setIsTimeMeasuring] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isLoadingTime, setIsLoadingTime] = useState(false);

  // 이미 측정이 시작된 상태라면 복원
  useEffect(() => {
    if (step.step_started_at && !step.step_ended_at) {
      setIsTimeMeasuring(true);
      const startTime = new Date(step.step_started_at).getTime();
      const now = Date.now();
      setElapsedSeconds(Math.floor((now - startTime) / 1000));
    } else if (step.duration_seconds) {
      setElapsedSeconds(step.duration_seconds);
    }
  }, [step.step_started_at, step.step_ended_at, step.duration_seconds]);

  // 타이머 실행
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;

    if (isTimeMeasuring) {
      interval = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
      }, 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isTimeMeasuring]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const handleStartStepTime = async () => {
    if (!onStartStepTime) return;
    setIsLoadingTime(true);
    try {
      await onStartStepTime();
      setIsTimeMeasuring(true);
      setElapsedSeconds(0);
    } catch (err) {
      console.error("시간 측정 시작 실패:", err);
    } finally {
      setIsLoadingTime(false);
    }
  };

  const handleEndStepTime = async () => {
    if (!onEndStepTime) return;
    setIsLoadingTime(true);
    try {
      await onEndStepTime();
      setIsTimeMeasuring(false);
    } catch (err) {
      console.error("시간 측정 종료 실패:", err);
    } finally {
      setIsLoadingTime(false);
    }
  };

  return (
    <div
      className={`bg-gray-800 rounded-2xl p-8 transition-all ${
        isCurrentStep ? "ring-2 ring-primary-500" : "opacity-60"
      }`}
    >
      {/* 단계 번호 */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <div
            className={`w-12 h-12 rounded-full flex items-center justify-center text-xl font-bold ${
              step.is_completed
                ? "bg-green-500 text-white"
                : "bg-primary-500 text-white"
            }`}
          >
            {step.is_completed ? "✓" : step.step.step_number}
          </div>
          <span className="text-gray-400">
            Step {step.step.step_number}
          </span>
        </div>

        {/* 시간 표시 */}
        {(isTimeMeasuring || step.duration_seconds) && (
          <div className={`flex items-center gap-2 px-4 py-2 rounded-lg ${
            isTimeMeasuring ? "bg-red-500/20 text-red-400" : "bg-green-500/20 text-green-400"
          }`}>
            <span className="text-2xl font-mono">
              {formatTime(elapsedSeconds)}
            </span>
            {isTimeMeasuring && (
              <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
            )}
          </div>
        )}
      </div>

      {/* 설명 */}
      <p className="text-2xl leading-relaxed text-white mb-6">
        {step.step.description}
      </p>

      {/* 팁 */}
      {step.step.tip && (
        <div className="bg-primary-900/50 rounded-lg p-4 mb-6">
          <p className="text-primary-300">
            💡 <span className="font-medium">팁:</span> {step.step.tip}
          </p>
        </div>
      )}

      {/* 이미지 */}
      {step.step.image_url && (
        <img
          src={step.step.image_url}
          alt={`Step ${step.step.step_number}`}
          className="rounded-lg max-w-md mb-6"
        />
      )}

      {/* 액션 버튼 */}
      <div className="flex flex-wrap gap-3">
        <Button variant="outline" onClick={onSpeak} className="text-white border-white hover:bg-white/10">
          🔊 읽어주기
        </Button>
        {hasTimer && (
          <Button variant="outline" onClick={onStartTimer} className="text-white border-white hover:bg-white/10">
            ⏱️ 타이머 시작
          </Button>
        )}

        {/* 시간 측정 버튼 */}
        {onStartStepTime && onEndStepTime && (
          <>
            {!isTimeMeasuring && !step.step_ended_at ? (
              <Button
                variant="outline"
                onClick={handleStartStepTime}
                disabled={isLoadingTime}
                className="text-green-400 border-green-400 hover:bg-green-400/10"
              >
                {isLoadingTime ? "..." : "▶ 시간 측정 시작"}
              </Button>
            ) : isTimeMeasuring ? (
              <Button
                variant="outline"
                onClick={handleEndStepTime}
                disabled={isLoadingTime}
                className="text-red-400 border-red-400 hover:bg-red-400/10"
              >
                {isLoadingTime ? "..." : "⏹ 시간 측정 종료"}
              </Button>
            ) : step.step_ended_at && step.duration_seconds ? (
              <div className="px-4 py-2 bg-gray-700 rounded-lg text-gray-300 text-sm">
                ✓ 소요시간: {step.duration_seconds < 60
                  ? `${step.duration_seconds}초`
                  : `${Math.floor(step.duration_seconds / 60)}분 ${step.duration_seconds % 60}초`
                }
              </div>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}