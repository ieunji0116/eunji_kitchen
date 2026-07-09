"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui";
import { cookingApi } from "@/lib/api";
import { CookingModeData, StepProgress } from "@/types";
import { CookingTimer } from "./CookingTimer";
import { IngredientsPanel } from "./IngredientsPanel";
import { StepCard } from "./StepCard";

interface CookingModeProps {
  sessionId: number;
}

export function CookingMode({ sessionId }: CookingModeProps) {
  const router = useRouter();
  const [data, setData] = useState<CookingModeData | null>(null);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [showIngredients, setShowIngredients] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [activeTimer, setActiveTimer] = useState<{ stepId: number; duration: number } | null>(null);

  // 화면 꺼짐 방지
  useEffect(() => {
    let wakeLock: any = null;

    const requestWakeLock = async () => {
      try {
        if ("wakeLock" in navigator) {
          wakeLock = await (navigator as any).wakeLock.request("screen");
        }
      } catch (err) {
        console.log("Wake Lock 실패:", err);
      }
    };

    requestWakeLock();

    return () => {
      if (wakeLock) {
        wakeLock.release();
      }
    };
  }, []);

  // 음성 인식
  useEffect(() => {
    if (!("webkitSpeechRecognition" in window)) return;

    const SpeechRecognition = (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.lang = "ko-KR";

    recognition.onresult = (event: any) => {
      const last = event.results.length - 1;
      const text = event.results[last][0].transcript.toLowerCase();

      if (text.includes("다음") || text.includes("넥스트")) {
        handleNextStep();
      } else if (text.includes("이전") || text.includes("백")) {
        handlePrevStep();
      } else if (text.includes("완료") || text.includes("체크")) {
        handleCompleteStep();
      }
    };

    try {
      recognition.start();
    } catch (e) {
      console.log("음성 인식 시작 실패");
    }

    return () => {
      try {
        recognition.stop();
      } catch (e) {}
    };
  }, [currentStepIndex]);

  const loadData = useCallback(async () => {
    try {
      const result = await cookingApi.getSession(sessionId);
      setData(result);
      // 현재 단계로 이동
      const currentIdx = result.steps.findIndex(
        (s) => s.step.step_number === result.session.current_step
      );
      setCurrentStepIndex(currentIdx >= 0 ? currentIdx : 0);
    } catch (err) {
      console.error("데이터 로드 실패:", err);
    } finally {
      setIsLoading(false);
    }
  }, [sessionId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const currentStep = data?.steps[currentStepIndex];

  const handleNextStep = () => {
    if (data && currentStepIndex < data.steps.length - 1) {
      setCurrentStepIndex(currentStepIndex + 1);
    }
  };

  const handlePrevStep = () => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex(currentStepIndex - 1);
    }
  };

  const handleCompleteStep = async () => {
    if (!currentStep || currentStep.is_completed) return;

    try {
      await cookingApi.completeStep(sessionId, currentStep.step_id);
      loadData();

      // 마지막 단계면 완료 처리
      if (data && currentStepIndex === data.steps.length - 1) {
        await cookingApi.completeSession(sessionId);
        router.push(`/cooking/${sessionId}/complete`);
      } else {
        handleNextStep();
      }
    } catch (err) {
      console.error("단계 완료 실패:", err);
    }
  };

  const handleStartTimer = async () => {
    if (!currentStep) return;

    try {
      const timerInfo = await cookingApi.getTimerInfo(sessionId, currentStep.step_id);
      if (timerInfo.duration_minutes) {
        setActiveTimer({
          stepId: currentStep.step_id,
          duration: timerInfo.duration_minutes * 60,
        });
      } else {
        alert("이 단계에는 타이머 시간이 없습니다");
      }
    } catch (err) {
      console.error("타이머 정보 로드 실패:", err);
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  // TTS로 단계 읽기
  const speakStep = () => {
    if (!currentStep || !("speechSynthesis" in window)) return;

    const utterance = new SpeechSynthesisUtterance(currentStep.step.description);
    utterance.lang = "ko-KR";
    utterance.rate = 0.9;
    speechSynthesis.speak(utterance);
  };

  // 스텝 시간 측정 시작
  const handleStartStepTime = async (stepId: number) => {
    try {
      await cookingApi.startStepTime(sessionId, stepId);
      loadData();
    } catch (err) {
      console.error("시간 측정 시작 실패:", err);
    }
  };

  // 스텝 시간 측정 종료
  const handleEndStepTime = async (stepId: number) => {
    try {
      await cookingApi.endStepTime(sessionId, stepId);
      loadData();
    } catch (err) {
      console.error("시간 측정 종료 실패:", err);
    }
  };

  if (isLoading || !data) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-900 text-white">
        <p>요리 모드 로딩 중...</p>
      </div>
    );
  }

  return (
    <div className={`min-h-screen bg-gray-900 text-white ${isFullscreen ? "p-4" : "p-4 md:p-8"}`}>
      {/* 상단 바 */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-xl font-bold">{data.session.recipe.title}</h1>
          <p className="text-gray-400 text-sm">
            {data.completed_steps} / {data.total_steps} 단계 완료
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={() => setShowIngredients(!showIngredients)} className="text-white">
            🥕 재료
          </Button>
          <Button variant="ghost" onClick={toggleFullscreen} className="text-white">
            {isFullscreen ? "⊠" : "⛶"} 전체화면
          </Button>
          <Button variant="ghost" onClick={() => router.back()} className="text-white">
            ✕ 나가기
          </Button>
        </div>
      </div>

      {/* 진행률 바 */}
      <div className="h-2 bg-gray-700 rounded-full mb-6">
        <div
          className="h-full bg-primary-500 rounded-full transition-all duration-300"
          style={{ width: `${(data.completed_steps / data.total_steps) * 100}%` }}
        />
      </div>

      <div className="flex gap-6">
        {/* 재료 패널 */}
        {showIngredients && (
          <IngredientsPanel
            ingredients={data.adjusted_ingredients}
            multiplier={data.session.servings_multiplier}
            onClose={() => setShowIngredients(false)}
          />
        )}

        {/* 메인 콘텐츠 */}
        <div className="flex-1">
          {currentStep && (
            <StepCard
              step={currentStep}
              isCurrentStep={true}
              onSpeak={speakStep}
              onStartTimer={handleStartTimer}
              onStartStepTime={() => handleStartStepTime(currentStep.step_id)}
              onEndStepTime={() => handleEndStepTime(currentStep.step_id)}
            />
          )}

          {/* 네비게이션 */}
          <div className="flex justify-between items-center mt-8">
            <Button
              variant="outline"
              onClick={handlePrevStep}
              disabled={currentStepIndex === 0}
              className="text-white border-white hover:bg-white/10"
            >
              ← 이전
            </Button>

            <div className="flex gap-2">
              {data.steps.map((step, idx) => (
                <button
                  key={step.id}
                  onClick={() => setCurrentStepIndex(idx)}
                  className={`w-3 h-3 rounded-full transition ${
                    idx === currentStepIndex
                      ? "bg-primary-500"
                      : step.is_completed
                      ? "bg-green-500"
                      : "bg-gray-600"
                  }`}
                />
              ))}
            </div>

            {currentStepIndex < data.steps.length - 1 ? (
              <Button onClick={handleCompleteStep}>
                완료 & 다음 →
              </Button>
            ) : (
              <Button onClick={handleCompleteStep}>
                🎉 요리 완료!
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* 타이머 */}
      {activeTimer && (
        <CookingTimer
          duration={activeTimer.duration}
          onComplete={() => {
            setActiveTimer(null);
            // 알림음
            if ("Notification" in window && Notification.permission === "granted") {
              new Notification("타이머 완료!", { body: "시간이 다 됐어요!" });
            }
          }}
          onClose={() => setActiveTimer(null)}
        />
      )}
    </div>
  );
}
