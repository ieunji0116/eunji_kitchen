import psycopg2

conn = psycopg2.connect(
    host="localhost",
    database="eunji_kitchen", 
    user="postgres",
    password="admin"
)
cur = conn.cursor()

# 테이블 확인 (다른 방법)
cur.execute("""
    SELECT c.relname 
    FROM pg_class c 
    JOIN pg_namespace n ON n.oid = c.relnamespace 
    WHERE c.relkind = 'r' AND n.nspname = 'public'
""")
tables = [row[0] for row in cur.fetchall()]
print("Tables:", tables)

if 'recipe' in tables:
    cur.execute("SELECT id, title, user_id FROM recipe")
    print("Recipes:", cur.fetchall())

cur.close()
conn.close()
