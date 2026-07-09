# 요리하려고만든앱 - 기능 상세 문서

> 최종 업데이트: 2026-07-09

## 목차

1. [사용자 & 인증](#1-사용자--인증)
2. [레시피 관리](#2-레시피-관리)
3. [식단표](#3-식단표)
4. [냉장고 관리](#4-냉장고-관리)
5. [장보기 목록](#5-장보기-목록)
6. [장바구니](#6-장바구니)
7. [요리 모드](#7-요리-모드)
8. [마이페이지](#8-마이페이지)
9. [관리자](#9-관리자)

---

## 1. 사용자 & 인증

### 기능
| 기능 | 설명 | 상태 |
|------|------|------|
| 회원가입 | 이메일/비밀번호로 가입 | ✅ |
| 로그인/로그아웃 | JWT 토큰 기반 인증 | ✅ |
| 사용자 등급 | bronze → silver → gold → platinum → diamond | ✅ |
| 역할 구분 | admin / user | ✅ |

### 관련 파일
- Backend: `backend/app/api/v1/endpoints/auth.py`
- Frontend: `frontend/src/app/login/page.tsx`, `frontend/src/app/register/page.tsx`

---

## 2. 레시피 관리

### 기능
| 기능 | 설명 | 상태 |
|------|------|------|
| 레시피 CRUD | 생성/조회/수정/삭제 | ✅ |
| 재료 관리 | 레시피별 재료, 양, 단위 지정 | ✅ |
| 조리 단계 | 순서별 설명, 이미지, 팁 | ✅ |
| 카테고리 분류 | 한식/중식/양식 등 | ✅ |
| 레시피 검색 | 키워드, 카테고리, 난이도, 조리시간 | ✅ |
| 난이도 표시 | 쉬움/보통/어려움 | ✅ |

### 관련 파일
- Backend: `backend/app/api/v1/endpoints/recipes.py`
- Frontend: `frontend/src/app/recipes/`

---

## 3. 식단표

### 기능
| 기능 | 설명 | 상태 |
|------|------|------|
| 월간 식단표 | 년/월 단위 식단 관리 | ✅ |
| 끼니별 계획 | 아침/점심/저녁/간식 | ✅ |
| 레시피 연결 | 레시피 또는 직접 입력 | ✅ |
| 메모 기능 | 식단별 메모 추가 | ✅ |

### 관련 파일
- Backend: `backend/app/api/v1/endpoints/meal_plans.py`
- Frontend: `frontend/src/app/meal-plans/page.tsx`

---

## 4. 냉장고 관리

### 기능
| 기능 | 설명 | 상태 |
|------|------|------|
| 재료 추가/삭제 | 냉장고에 재료 관리 | ✅ |
| 보관 위치 | 냉장/냉동/실온 분류 | ✅ |
| 유통기한 관리 | 유통기한 임박/만료 알림 | ✅ |
| 부족 재료 표시 | 재료 부족 상태 표시 | ✅ |
| 상태 분류 | 배송중/냉장고 보관중 | ✅ |
| 레시피 추천 | 냉장고 재료 기반 추천 | ✅ |
| 추천 등급 | Perfect(100%) / Almost(80%+) / Partial(60%+) | ✅ |
| 대체 재료 | 없는 재료의 대체품 제안 | ✅ |

### 관련 파일
- Backend: `backend/app/api/v1/endpoints/fridge.py`
- Frontend: `frontend/src/app/fridge/page.tsx`, `frontend/src/app/fridge/recommend/page.tsx`

---

## 5. 장보기 목록

### 기능
| 기능 | 설명 | 상태 |
|------|------|------|
| 장보기 목록 생성 | 식단표 기반 또는 직접 생성 | ✅ |
| 재료 체크 | 구매 완료 체크 | ✅ |
| 카테고리 그룹 | 재료 종류별 그룹화 | ✅ |
| 냉장고 연동 | 냉장고에 있는 재료 표시 | ✅ |

### 관련 파일
- Backend: `backend/app/api/v1/endpoints/shopping.py`
- Frontend: `frontend/src/app/shopping/page.tsx`

---

## 6. 장바구니

### 기능
| 기능 | 설명 | 상태 |
|------|------|------|
| 재료 추가 | 재료 검색 후 장바구니 추가 | ✅ |
| 쇼핑몰 링크 | 쿠팡/마켓컬리/네이버 등 링크 연결 | ✅ |
| 쇼핑몰별 그룹 | 쇼핑몰별로 재료 그룹화 | ✅ |
| 수량 조절 | 재료 수량 +/- | ✅ |
| 총 금액 계산 | 장바구니 총액 표시 | ✅ |
| **1인분당 비용** | 인분수 조절하여 1인분 비용 계산 | ✅ |
| **상태 관리** | 장바구니 → 구매완료 → 배송중 → 냉장고 | ✅ |
| **유통기한 입력** | 배송중/냉장고 상태에서 유통기한 기록 | ✅ |

### 상태 흐름
```
장바구니(cart) → 구매완료(purchased) → 배송중(shipping) → 냉장고(in_fridge)
```

### 관련 파일
- Backend: `backend/app/api/v1/endpoints/cart.py`
- Frontend: `frontend/src/app/cart/page.tsx`

---

## 7. 요리 모드

### 기능
| 기능 | 설명 | 상태 |
|------|------|------|
| 요리 세션 | 레시피 선택하여 요리 시작 | ✅ |
| 단계별 진행 | 이전/다음 단계 이동 | ✅ |
| 인분 조절 | 재료 양 자동 계산 | ✅ |
| 진행률 표시 | 완료 단계 / 전체 단계 | ✅ |
| TTS 읽기 | 조리 단계 음성으로 읽기 | ✅ |
| 음성 인식 | "다음", "이전", "완료" 음성 명령 | ✅ |
| 타이머 | 조리 단계에서 타이머 추출 및 실행 | ✅ |
| 화면 꺼짐 방지 | Wake Lock API | ✅ |
| 전체화면 모드 | 요리 중 전체화면 | ✅ |
| **스텝 시간 측정** | 시작/종료 버튼으로 각 단계 소요시간 기록 | ✅ |
| **시간 통계** | 세션별/레시피별 평균 소요시간 조회 | ✅ |

### 관련 파일
- Backend: `backend/app/api/v1/endpoints/cooking.py`
- Frontend: `frontend/src/app/cooking/[sessionId]/page.tsx`
- Components: `frontend/src/components/cooking/`

---

## 8. 마이페이지

### 기능
| 기능 | 설명 | 상태 |
|------|------|------|
| 프로필 조회 | 이름, 이메일, 등급, 가입일 등 | ✅ |
| **요리 다이어리** | 요리 완성 사진 갤러리 | ✅ |
| 요리 기록 | 전체 요리 기록 목록 | ✅ |
| 통계 | 총 요리 횟수, 평균 별점 등 | ✅ |
| 로그아웃 | 로그아웃 기능 | ✅ |

### 관련 파일
- Frontend: `frontend/src/app/mypage/page.tsx`

---

## 9. 관리자

### 기능
| 기능 | 설명 | 상태 |
|------|------|------|
| **독립 레이아웃** | 관리자 전용 네비게이션 | ✅ |
| 대시보드 | 전체 통계 요약 | ✅ |
| 재료 관리 | 재료 CRUD, 카테고리 지정 | ✅ |
| **재료 영양정보** | 칼로리, 탄수화물, 단백질, 지방, 나트륨 등 | ✅ |
| 회원 관리 | 회원 목록, 역할/등급 변경 | ✅ |
| 쇼핑 링크 관리 | 재료별 쇼핑몰 링크 등록 | ✅ |

### 재료 영양정보 필드
- 1회 제공량 (serving_size)
- 칼로리 (calories)
- 탄수화물 (carbohydrates)
- 단백질 (protein)
- 지방 (fat)
- 나트륨 (sodium)
- 당류 (sugar)
- 식이섬유 (fiber)
- 포화지방 (saturated_fat)
- 콜레스테롤 (cholesterol)

### 관련 파일
- Backend: `backend/app/api/v1/endpoints/admin.py`
- Frontend: `frontend/src/app/admin/`

---

## 페이지 구조

### 사용자 페이지
| 경로 | 설명 |
|------|------|
| `/` | 홈 (레시피 목록) |
| `/recipes/[id]` | 레시피 상세 |
| `/recipes/new` | 레시피 작성 |
| `/meal-plans` | 식단표 |
| `/fridge` | 냉장고 관리 |
| `/fridge/recommend` | 냉장고 털기 (레시피 추천) |
| `/shopping` | 장보기 목록 |
| `/cart` | 장바구니 |
| `/cooking/[sessionId]` | 요리 모드 |
| `/records` | 요리 기록 |
| `/mypage` | 마이페이지 |
| `/login` | 로그인 |
| `/register` | 회원가입 |

### 관리자 페이지
| 경로 | 설명 |
|------|------|
| `/admin` | 관리자 대시보드 |
| `/admin/ingredients` | 재료 관리 |
| `/admin/users` | 회원 관리 |
| `/admin/shopping-links` | 쇼핑 링크 관리 |

---

## API 엔드포인트 요약

### 인증 `/api/v1/auth`
- `POST /register` - 회원가입
- `POST /login` - 로그인
- `POST /refresh` - 토큰 갱신
- `GET /me` - 현재 사용자 정보

### 레시피 `/api/v1/recipes`
- `GET /` - 목록 조회
- `GET /search` - 검색
- `GET /{id}` - 상세 조회
- `POST /` - 생성
- `PATCH /{id}` - 수정
- `DELETE /{id}` - 삭제

### 식단표 `/api/v1/meal-plans`
- `GET /` - 목록
- `GET /{year}/{month}` - 월별 조회
- `POST /` - 생성
- `POST /{id}/meals` - 식사 추가

### 냉장고 `/api/v1/fridge`
- `GET /` - 재료 목록
- `GET /summary` - 요약 통계
- `GET /expiring` - 유통기한 임박
- `GET /recommend-recipes/tiers` - 레시피 추천 (등급별)
- `GET /by-status` - 상태별 조회
- `POST /` - 재료 추가
- `PATCH /{id}` - 재료 수정
- `PATCH /{id}/status` - 상태 변경
- `DELETE /{id}` - 재료 삭제

### 장바구니 `/api/v1/cart`
- `GET /` - 장바구니 조회
- `GET /by-status` - 상태별 조회
- `GET /cost-per-serving` - 1인분당 비용
- `GET /summary` - 쇼핑몰별 요약
- `POST /` - 재료 추가
- `PATCH /{id}` - 수정
- `PATCH /{id}/status` - 상태 변경
- `DELETE /{id}` - 삭제
- `DELETE /` - 전체 비우기

### 요리 `/api/v1/cooking`
- `POST /sessions` - 요리 시작
- `GET /sessions/{id}` - 세션 조회
- `POST /sessions/{id}/steps/{stepId}/complete` - 단계 완료
- `POST /sessions/{id}/steps/{stepId}/start-time` - 시간 측정 시작
- `POST /sessions/{id}/steps/{stepId}/end-time` - 시간 측정 종료
- `GET /sessions/{id}/time-stats` - 세션 시간 통계
- `GET /recipes/{id}/time-stats` - 레시피 평균 시간
- `POST /sessions/{id}/complete` - 요리 완료
- `GET /records` - 요리 기록 목록
- `POST /records` - 기록 생성

### 관리자 `/api/v1/admin`
- `GET /ingredients` - 재료 관리
- `POST /ingredients` - 재료 추가 (영양정보 포함)
- `GET /users` - 회원 관리
- `PATCH /users/{id}` - 회원 수정
- `GET /shopping-links` - 쇼핑 링크
- `POST /shopping-links` - 링크 추가

---

## 데이터베이스 모델

### 주요 모델
- `User` - 사용자
- `Recipe` - 레시피
- `RecipeIngredient` - 레시피-재료 연결
- `CookingStep` - 조리 단계
- `Category` - 카테고리
- `Ingredient` - 재료 (영양정보 포함)
- `MealPlan` - 식단표
- `MealPlanItem` - 식단 항목
- `FridgeItem` - 냉장고 재료
- `ShoppingList` - 장보기 목록
- `ShoppingItem` - 장보기 항목
- `IngredientShoppingLink` - 쇼핑몰 링크
- `CartItem` - 장바구니 항목
- `CookingSession` - 요리 세션
- `CookingStepProgress` - 단계별 진행상황 (시간 측정 포함)
- `CookingRecord` - 요리 기록