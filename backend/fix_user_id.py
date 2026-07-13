# 백엔드 앱 컨텍스트에서 DB 업데이트
import sys
sys.path.insert(0, '.')

from app.core.database import SessionLocal
from app.models import Recipe

db = SessionLocal()

# Recipe 2 찾기
recipe = db.query(Recipe).filter(Recipe.id == 2).first()
if recipe:
    print(f"Before: Recipe {recipe.id} - {recipe.title} - user_id: {recipe.user_id}")
    recipe.user_id = 2  # 이은지의 user_id
    db.commit()
    db.refresh(recipe)
    print(f"After: Recipe {recipe.id} - {recipe.title} - user_id: {recipe.user_id}")
else:
    print("Recipe 2 not found")

db.close()
