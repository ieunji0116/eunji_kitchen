# 요리하려고만든앱

개인 요리 레시피 관리 앱

## 기술 스택

- **Backend**: FastAPI (Python 3.12)
- **Frontend**: Next.js 14 (TypeScript)
- **Database**: PostgreSQL 16
- **Styling**: Tailwind CSS

## 주요 기능

- **레시피 관리** - CRUD, 재료/단계 관리, 검색
- **식단표** - 월간 식단 계획, 끼니별 관리
- **냉장고 관리** - 재료 관리, 유통기한, 레시피 추천
- **장바구니** - 쇼핑몰 연동, 상태 관리(구매→배송→냉장고), 1인분당 비용 계산
- **요리 모드** - 단계별 진행, 타이머, 음성 인식, 스텝별 시간 측정
- **마이페이지** - 요리 다이어리, 통계
- **관리자** - 재료/회원/쇼핑링크 관리, 영양정보

> 상세 기능은 [docs/FEATURES.md](docs/FEATURES.md) 참고

## 프로젝트 구조

```
eunji_kitchen/
├── backend/                 # FastAPI 백엔드
│   ├── app/
│   │   ├── api/            # API 엔드포인트
│   │   ├── core/           # 설정, DB, 예외처리
│   │   ├── crud/           # CRUD 로직
│   │   ├── models/         # SQLAlchemy 모델
│   │   └── schemas/        # Pydantic 스키마
│   └── requirements.txt
├── frontend/               # Next.js 프론트엔드
│   ├── src/
│   │   ├── app/           # App Router 페이지
│   │   ├── components/    # React 컴포넌트
│   │   ├── lib/           # API 클라이언트
│   │   └── types/         # TypeScript 타입
│   └── package.json
├── docs/                   # 문서
│   └── FEATURES.md        # 기능 상세 문서
└── docker-compose.yml
```

## 시작하기

### 1. 환경변수 설정

```bash
cp .env.example .env
```

### 2. Docker로 실행 (권장)

```bash
docker-compose up -d
```

- Frontend: http://localhost:3000
- Backend API: http://localhost:8000
- API Docs: http://localhost:8000/api/v1/docs

### 3. 로컬 개발 (Docker 없이)

**백엔드:**
```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

**프론트엔드:**
```bash
cd frontend
npm install
npm run dev
```

## 문서

- [기능 상세 문서](docs/FEATURES.md) - 전체 기능 목록 및 API 엔드포인트