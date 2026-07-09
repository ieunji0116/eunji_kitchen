#!/usr/bin/env python3
"""
은지의 주방 - Docker 배포 스크립트
FastAPI + Next.js + PostgreSQL 기반 요리 관리 앱
"""

import os
import sys
import subprocess
import shutil
from pathlib import Path

# 색상 코드
class Colors:
    HEADER = '\033[95m'
    BLUE = '\033[94m'
    CYAN = '\033[96m'
    GREEN = '\033[92m'
    YELLOW = '\033[93m'
    RED = '\033[91m'
    ENDC = '\033[0m'
    BOLD = '\033[1m'

def print_color(text: str, color: str = Colors.ENDC):
    """컬러 텍스트 출력"""
    print(f"{color}{text}{Colors.ENDC}")

def print_header():
    """헤더 출력"""
    print_color("""
╔══════════════════════════════════════════════════════════════╗
║                                                              ║
║                 🍳 요리하려고만든앱 🍳                        ║
║              Cooking App Management System                   ║
║                                                              ║
║           FastAPI + Next.js + PostgreSQL                     ║
║                                                              ║
╚══════════════════════════════════════════════════════════════╝
    """, Colors.CYAN)

def check_docker():
    """Docker 설치 확인"""
    print_color("\n🔍 Docker 설치 확인 중...", Colors.BLUE)

    # Docker 확인
    docker_path = shutil.which("docker")
    if not docker_path:
        print_color("❌ Docker가 설치되어 있지 않습니다.", Colors.RED)
        print_color("   Docker Desktop을 설치해주세요: https://www.docker.com/products/docker-desktop", Colors.YELLOW)
        return False

    # Docker Compose 확인 (v2)
    try:
        result = subprocess.run(
            ["docker", "compose", "version"],
            capture_output=True,
            text=True
        )
        if result.returncode != 0:
            # v1 방식 시도
            compose_path = shutil.which("docker-compose")
            if not compose_path:
                print_color("❌ Docker Compose가 설치되어 있지 않습니다.", Colors.RED)
                return False
    except Exception:
        print_color("❌ Docker Compose 확인 실패", Colors.RED)
        return False

    # Docker 데몬 실행 확인
    try:
        result = subprocess.run(
            ["docker", "info"],
            capture_output=True,
            text=True
        )
        if result.returncode != 0:
            print_color("❌ Docker 데몬이 실행되고 있지 않습니다.", Colors.RED)
            print_color("   Docker Desktop을 실행해주세요.", Colors.YELLOW)
            return False
    except Exception:
        print_color("❌ Docker 데몬 확인 실패", Colors.RED)
        return False

    print_color("✅ Docker 환경 확인 완료", Colors.GREEN)
    return True

def check_env_file():
    """환경 변수 파일 확인 및 생성"""
    env_path = Path(".env")
    env_example_path = Path(".env.example")

    if env_path.exists():
        print_color("✅ .env 파일이 존재합니다.", Colors.GREEN)
        return True

    print_color("\n⚠️  .env 파일이 없습니다.", Colors.YELLOW)

    # .env.example이 있으면 복사
    if env_example_path.exists():
        print_color("   .env.example을 복사하여 .env를 생성합니다.", Colors.BLUE)
        shutil.copy(env_example_path, env_path)
    else:
        # 기본 .env 생성
        print_color("   기본 .env 파일을 생성합니다.", Colors.BLUE)
        default_env = """# 은지의 주방 환경 설정

# Database
DB_USER=postgres
DB_PASSWORD=admin
DB_NAME=eunji_kitchen
DB_HOST=postgres
DB_PORT=5432

# Backend
BACKEND_PORT=8000
SECRET_KEY=your-secret-key-change-in-production

# Frontend
NEXT_PUBLIC_API_URL=http://localhost:8000
FRONTEND_PORT=3000

# Environment
ENV=development
"""
        env_path.write_text(default_env, encoding="utf-8")

    print_color("✅ .env 파일이 생성되었습니다.", Colors.GREEN)
    print_color("   필요에 따라 .env 파일을 수정해주세요.", Colors.YELLOW)
    return True

def run_docker_compose(command: list, env: str = "development"):
    """Docker Compose 명령 실행"""
    compose_file = "docker-compose.yml"
    if env == "production":
        prod_file = "docker-compose.prod.yml"
        if Path(prod_file).exists():
            compose_file = prod_file

    full_command = ["docker", "compose", "-f", compose_file] + command

    try:
        subprocess.run(full_command, check=True)
        return True
    except subprocess.CalledProcessError as e:
        print_color(f"❌ 명령 실행 실패: {e}", Colors.RED)
        return False
    except FileNotFoundError:
        # docker-compose v1 방식 시도
        full_command = ["docker-compose", "-f", compose_file] + command
        try:
            subprocess.run(full_command, check=True)
            return True
        except Exception as e:
            print_color(f"❌ 명령 실행 실패: {e}", Colors.RED)
            return False

def start_dev():
    """개발 모드로 시작"""
    print_color("\n🚀 개발 모드로 시작합니다...", Colors.CYAN)
    print_color("   Frontend: http://localhost:3000", Colors.BLUE)
    print_color("   Backend API: http://localhost:8000", Colors.BLUE)
    print_color("   API Docs: http://localhost:8000/docs", Colors.BLUE)
    print()
    return run_docker_compose(["up", "-d"], "development")

def start_prod():
    """프로덕션 모드로 시작"""
    print_color("\n🚀 프로덕션 모드로 시작합니다...", Colors.CYAN)
    return run_docker_compose(["up", "-d"], "production")

def stop_services():
    """서비스 중지"""
    print_color("\n🛑 서비스를 중지합니다...", Colors.YELLOW)
    return run_docker_compose(["down"])

def rebuild_services():
    """서비스 재빌드"""
    print_color("\n🔨 서비스를 재빌드합니다...", Colors.CYAN)
    return run_docker_compose(["up", "-d", "--build"])

def show_logs():
    """로그 표시"""
    print_color("\n📋 로그를 표시합니다... (Ctrl+C로 종료)", Colors.BLUE)
    try:
        subprocess.run(["docker", "compose", "logs", "-f"])
    except KeyboardInterrupt:
        print()

def show_status():
    """서비스 상태 확인"""
    print_color("\n📊 서비스 상태:", Colors.BLUE)
    subprocess.run(["docker", "compose", "ps"])

def cleanup():
    """캐시 및 볼륨 정리"""
    print_color("\n🧹 캐시 및 볼륨을 정리합니다...", Colors.YELLOW)

    confirm = input("⚠️  모든 데이터가 삭제됩니다. 계속하시겠습니까? (y/N): ")
    if confirm.lower() != 'y':
        print_color("취소되었습니다.", Colors.BLUE)
        return False

    run_docker_compose(["down", "-v", "--rmi", "local"])

    # __pycache__ 정리
    print_color("   Python 캐시 정리 중...", Colors.BLUE)
    for cache_dir in Path(".").rglob("__pycache__"):
        shutil.rmtree(cache_dir, ignore_errors=True)

    # node_modules 정리 (선택적)
    node_modules = Path("frontend/node_modules")
    if node_modules.exists():
        confirm_node = input("   node_modules도 삭제하시겠습니까? (y/N): ")
        if confirm_node.lower() == 'y':
            shutil.rmtree(node_modules, ignore_errors=True)
            print_color("   node_modules 삭제 완료", Colors.GREEN)

    # .next 정리
    next_dir = Path("frontend/.next")
    if next_dir.exists():
        shutil.rmtree(next_dir, ignore_errors=True)
        print_color("   .next 캐시 삭제 완료", Colors.GREEN)

    print_color("✅ 정리 완료", Colors.GREEN)
    return True

def run_migrations():
    """데이터베이스 마이그레이션 실행"""
    print_color("\n🗃️  데이터베이스 마이그레이션을 실행합니다...", Colors.CYAN)
    try:
        subprocess.run([
            "docker", "compose", "exec", "backend",
            "alembic", "upgrade", "head"
        ], check=True)
        print_color("✅ 마이그레이션 완료", Colors.GREEN)
        return True
    except subprocess.CalledProcessError:
        print_color("❌ 마이그레이션 실패", Colors.RED)
        return False

def show_menu():
    """메뉴 표시"""
    print_color("""
┌─────────────────────────────────────────┐
│             🍳 메뉴 선택                │
├─────────────────────────────────────────┤
│  1. 개발 모드 시작                      │
│  2. 프로덕션 모드 시작                  │
│  3. 서비스 중지                         │
│  4. 서비스 재빌드                       │
│  5. 로그 보기                           │
│  6. 상태 확인                           │
│  7. DB 마이그레이션                     │
│  8. 캐시/볼륨 정리                      │
│  0. 종료                                │
└─────────────────────────────────────────┘
    """, Colors.CYAN)

def main():
    """메인 함수"""
    # 스크립트 위치로 이동
    script_dir = Path(__file__).parent.absolute()
    os.chdir(script_dir)

    print_header()

    # Docker 확인
    if not check_docker():
        sys.exit(1)

    # 환경 변수 확인
    if not check_env_file():
        sys.exit(1)

    # 명령줄 인수 처리
    if len(sys.argv) > 1:
        command = sys.argv[1].lower()
        commands = {
            "dev": start_dev,
            "prod": start_prod,
            "stop": stop_services,
            "rebuild": rebuild_services,
            "logs": show_logs,
            "status": show_status,
            "migrate": run_migrations,
            "cleanup": cleanup,
        }
        if command in commands:
            commands[command]()
            return
        else:
            print_color(f"알 수 없는 명령: {command}", Colors.RED)
            print_color("사용 가능한 명령: dev, prod, stop, rebuild, logs, status, migrate, cleanup", Colors.YELLOW)
            return

    # 대화형 메뉴
    while True:
        show_menu()
        choice = input("선택 (0-8): ").strip()

        if choice == "1":
            start_dev()
        elif choice == "2":
            start_prod()
        elif choice == "3":
            stop_services()
        elif choice == "4":
            rebuild_services()
        elif choice == "5":
            show_logs()
        elif choice == "6":
            show_status()
        elif choice == "7":
            run_migrations()
        elif choice == "8":
            cleanup()
        elif choice == "0":
            print_color("\n👋 안녕히 가세요! 맛있는 요리하세요~", Colors.CYAN)
            break
        else:
            print_color("잘못된 선택입니다.", Colors.RED)

        input("\nEnter를 눌러 계속...")

if __name__ == "__main__":
    main()
