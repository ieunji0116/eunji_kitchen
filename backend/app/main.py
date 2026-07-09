from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .api.v1.router import api_router
from .core.config import settings
from .core.database import engine, Base


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: 테이블 생성
    Base.metadata.create_all(bind=engine)
    yield
    # Shutdown


def create_application() -> FastAPI:
    application = FastAPI(
        title=settings.APP_NAME,
        description="은지의 요리 레시피 관리 앱 API",
        version=settings.APP_VERSION,
        openapi_url=f"{settings.API_V1_PREFIX}/openapi.json",
        docs_url=f"{settings.API_V1_PREFIX}/docs",
        redoc_url=f"{settings.API_V1_PREFIX}/redoc",
        lifespan=lifespan,
    )

    # CORS 설정
    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.CORS_ORIGINS,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # API 라우터 등록
    application.include_router(api_router, prefix=settings.API_V1_PREFIX)

    return application


app = create_application()


@app.get("/")
def root():
    return {
        "message": "은지의 주방에 오신 것을 환영합니다!",
        "docs": f"{settings.API_V1_PREFIX}/docs",
    }


@app.get("/health")
def health_check():
    return {"status": "healthy"}
