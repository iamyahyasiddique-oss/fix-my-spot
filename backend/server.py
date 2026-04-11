from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, UploadFile, File, Depends
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone, timedelta
from bson import ObjectId
import os
import logging
import bcrypt
import jwt
import secrets

from emergentintegrations.llm.openai import OpenAISpeechToText

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT configuration
JWT_SECRET = os.environ.get("JWT_SECRET")
JWT_ALGORITHM = "HS256"

# Initialize OpenAI Speech-to-Text
stt = OpenAISpeechToText(api_key=os.environ.get("EMERGENT_LLM_KEY"))

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ==================== PASSWORD & JWT UTILITIES ====================
def hash_password(password: str) -> str:
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(password.encode("utf-8"), salt)
    return hashed.decode("utf-8")

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return bcrypt.checkpw(plain_password.encode("utf-8"), hashed_password.encode("utf-8"))

def create_access_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(minutes=15),
        "type": "access"
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def create_refresh_token(user_id: str) -> str:
    payload = {
        "sub": user_id,
        "exp": datetime.now(timezone.utc) + timedelta(days=7),
        "type": "refresh"
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user = await db.users.find_one({"id": payload["sub"]})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        user.pop("_id", None)
        user.pop("password_hash", None)
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

# ==================== MODELS ====================
class UserRegister(BaseModel):
    email: EmailStr
    password: str
    name: str
    role: str = "citizen"  # citizen or municipal

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: str
    email: str
    name: str
    role: str
    points: int = 0
    badges: List[str] = []
    created_at: str

class IssueCreate(BaseModel):
    title: str
    description: str
    category: str  # pothole, garbage, streetlight, sewage, water, electrical, etc.
    location: Dict[str, float]  # {lat: float, lng: float}
    address: str
    photo_url: Optional[str] = None
    photos: Optional[List[str]] = []  # Multiple base64 images

class IssueUpdate(BaseModel):
    status: Optional[str] = None  # pending, in-progress, resolved
    assigned_to: Optional[str] = None

class IssueResponse(BaseModel):
    id: str
    title: str
    description: str
    category: str
    status: str
    location: Dict[str, float]
    address: str
    photo_url: Optional[str]
    photos: Optional[List[str]] = []
    created_by: str
    created_by_name: str
    assigned_to: Optional[str]
    created_at: str
    updated_at: str
    comments_count: int = 0

class CommentCreate(BaseModel):
    text: str

class CommentResponse(BaseModel):
    id: str
    issue_id: str
    user_id: str
    user_name: str
    text: str
    created_at: str

class LeaderboardEntry(BaseModel):
    user_id: str
    name: str
    points: int
    badges: List[str]
    issues_reported: int

# ==================== BRUTE FORCE PROTECTION ====================
async def check_brute_force(identifier: str):
    attempt = await db.login_attempts.find_one({"identifier": identifier})
    if attempt and attempt["count"] >= 5:
        lockout_until = attempt["lockout_until"]
        if lockout_until > datetime.now(timezone.utc):
            raise HTTPException(status_code=429, detail="Too many failed attempts. Try again later.")
        else:
            await db.login_attempts.delete_one({"identifier": identifier})

async def record_failed_login(identifier: str):
    attempt = await db.login_attempts.find_one({"identifier": identifier})
    if attempt:
        count = attempt["count"] + 1
        lockout_until = datetime.now(timezone.utc) + timedelta(minutes=15) if count >= 5 else None
        await db.login_attempts.update_one(
            {"identifier": identifier},
            {"$set": {"count": count, "lockout_until": lockout_until}}
        )
    else:
        await db.login_attempts.insert_one({
            "identifier": identifier,
            "count": 1,
            "lockout_until": None
        })

async def clear_failed_logins(identifier: str):
    await db.login_attempts.delete_one({"identifier": identifier})

# ==================== AUTH ENDPOINTS ====================
@api_router.post("/auth/register")
async def register(user: UserRegister, response: Response):
    import uuid
    email = user.email.lower()
    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = str(uuid.uuid4())
    user_doc = {
        "id": user_id,
        "email": email,
        "password_hash": hash_password(user.password),
        "name": user.name,
        "role": user.role,
        "points": 0,
        "badges": [],
        "created_at": datetime.now(timezone.utc)
    }
    result = await db.users.insert_one(user_doc)
    
    access_token = create_access_token(user_id, email)
    refresh_token = create_refresh_token(user_id)
    
    response.set_cookie(
        key="access_token", value=access_token, httponly=True,
        secure=False, samesite="lax", max_age=900, path="/"
    )
    response.set_cookie(
        key="refresh_token", value=refresh_token, httponly=True,
        secure=False, samesite="lax", max_age=604800, path="/"
    )
    
    return {
        "id": user_id,
        "email": email,
        "name": user.name,
        "role": user.role,
        "points": 0,
        "badges": [],
        "created_at": user_doc["created_at"].isoformat()
    }

@api_router.post("/auth/login")
async def login(credentials: UserLogin, request: Request, response: Response):
    email = credentials.email.lower()
    ip = request.client.host
    identifier = f"{ip}:{email}"
    
    await check_brute_force(identifier)
    
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(credentials.password, user["password_hash"]):
        await record_failed_login(identifier)
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    await clear_failed_logins(identifier)
    
    user_id = user["id"]
    access_token = create_access_token(user_id, email)
    refresh_token = create_refresh_token(user_id)
    
    response.set_cookie(
        key="access_token", value=access_token, httponly=True,
        secure=False, samesite="lax", max_age=900, path="/"
    )
    response.set_cookie(
        key="refresh_token", value=refresh_token, httponly=True,
        secure=False, samesite="lax", max_age=604800, path="/"
    )
    
    return {
        "id": user_id,
        "email": user["email"],
        "name": user["name"],
        "role": user["role"],
        "points": user.get("points", 0),
        "badges": user.get("badges", []),
        "created_at": user["created_at"].isoformat() if isinstance(user["created_at"], datetime) else user["created_at"]
    }

@api_router.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie(key="access_token", path="/")
    response.delete_cookie(key="refresh_token", path="/")
    return {"message": "Logged out successfully"}

@api_router.get("/auth/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    return current_user

@api_router.post("/auth/refresh")
async def refresh(request: Request, response: Response):
    token = request.cookies.get("refresh_token")
    if not token:
        raise HTTPException(status_code=401, detail="No refresh token")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "refresh":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user_id = payload["sub"]
        user = await db.users.find_one({"id": user_id})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        
        access_token = create_access_token(user_id, user["email"])
        response.set_cookie(
            key="access_token", value=access_token, httponly=True,
            secure=False, samesite="lax", max_age=900, path="/"
        )
        return {"message": "Token refreshed"}
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Refresh token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid refresh token")

@api_router.post("/auth/google-session")
async def google_session(request: Request, response: Response):
    import httpx
    import uuid
    
    session_id = request.headers.get("X-Session-ID")
    if not session_id:
        raise HTTPException(status_code=400, detail="Session ID required")
    
    try:
        async with httpx.AsyncClient() as client:
            resp = await client.get(
                "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
                headers={"X-Session-ID": session_id}
            )
            
            if resp.status_code != 200:
                raise HTTPException(status_code=401, detail="Invalid session")
            
            session_data = resp.json()
            email = session_data["email"]
            name = session_data.get("name", email.split("@")[0])
            picture = session_data.get("picture", "")
            
            existing_user = await db.users.find_one({"email": email})
            
            if existing_user:
                user_id = existing_user["id"]
                await db.users.update_one(
                    {"id": user_id},
                    {"$set": {"name": name, "picture": picture}}
                )
            else:
                user_id = str(uuid.uuid4())
                await db.users.insert_one({
                    "id": user_id,
                    "email": email,
                    "name": name,
                    "picture": picture,
                    "role": "citizen",
                    "points": 0,
                    "badges": [],
                    "created_at": datetime.now(timezone.utc)
                })
            
            access_token = create_access_token(user_id, email)
            refresh_token = create_refresh_token(user_id)
            
            response.set_cookie(
                key="access_token", value=access_token, httponly=True,
                secure=False, samesite="lax", max_age=900, path="/"
            )
            response.set_cookie(
                key="refresh_token", value=refresh_token, httponly=True,
                secure=False, samesite="lax", max_age=604800, path="/"
            )
            
            user = await db.users.find_one({"id": user_id}, {"_id": 0, "password_hash": 0})
            return user
            
    except Exception as e:
        logger.error(f"Google auth error: {str(e)}")
        raise HTTPException(status_code=500, detail="Authentication failed")

# ==================== ISSUE ENDPOINTS ====================
@api_router.post("/issues")
async def create_issue(issue: IssueCreate, current_user: dict = Depends(get_current_user)):
    import uuid
    issue_id = str(uuid.uuid4())
    issue_doc = {
        "id": issue_id,
        "title": issue.title,
        "description": issue.description,
        "category": issue.category,
        "status": "pending",
        "location": issue.location,
        "address": issue.address,
        "photo_url": issue.photo_url,
        "photos": issue.photos or [],
        "created_by": current_user["id"],
        "created_by_name": current_user["name"],
        "assigned_to": None,
        "created_at": datetime.now(timezone.utc),
        "updated_at": datetime.now(timezone.utc)
    }
    result = await db.issues.insert_one(issue_doc)
    
    # Award points to user
    await db.users.update_one(
        {"id": current_user["id"]},
        {"$inc": {"points": 10}}
    )
    
    # Check for badges
    user_issues_count = await db.issues.count_documents({"created_by": current_user["id"]})
    badges = []
    if user_issues_count >= 1:
        badges.append("First Reporter")
    if user_issues_count >= 5:
        badges.append("Active Citizen")
    if user_issues_count >= 10:
        badges.append("Community Champion")
    
    if badges:
        await db.users.update_one(
            {"id": current_user["id"]},
            {"$addToSet": {"badges": {"$each": badges}}}
        )
    
    return {
        "id": str(result.inserted_id),
        **issue_doc,
        "created_at": issue_doc["created_at"].isoformat(),
        "updated_at": issue_doc["updated_at"].isoformat(),
        "comments_count": 0
    }

@api_router.get("/issues")
async def get_issues(
    status: Optional[str] = None,
    category: Optional[str] = None,
    search: Optional[str] = None,
    my_issues: bool = False,
    current_user: Optional[dict] = Depends(get_current_user)
):
    query = {}
    if status:
        query["status"] = status
    if category:
        query["category"] = category
    if search:
        query["$or"] = [
            {"title": {"$regex": search, "$options": "i"}},
            {"description": {"$regex": search, "$options": "i"}},
            {"address": {"$regex": search, "$options": "i"}}
        ]
    if my_issues and current_user:
        query["created_by"] = current_user["id"]
    
    issues = await db.issues.find(query, {"_id": 0}).sort("created_at", -1).to_list(1000)
    
    # Add comments count
    for issue in issues:
        issue["comments_count"] = await db.comments.count_documents({"issue_id": issue.get("id", "")})
        if isinstance(issue.get("created_at"), datetime):
            issue["created_at"] = issue["created_at"].isoformat()
        if isinstance(issue.get("updated_at"), datetime):
            issue["updated_at"] = issue["updated_at"].isoformat()
    
    return issues

@api_router.get("/issues/{issue_id}")
async def get_issue(issue_id: str):
    issue = await db.issues.find_one({"id": issue_id}, {"_id": 0})
    if not issue:
        raise HTTPException(status_code=404, detail="Issue not found")
    
    issue["comments_count"] = await db.comments.count_documents({"issue_id": issue_id})
    if isinstance(issue.get("created_at"), datetime):
        issue["created_at"] = issue["created_at"].isoformat()
    if isinstance(issue.get("updated_at"), datetime):
        issue["updated_at"] = issue["updated_at"].isoformat()
    
    return issue

@api_router.patch("/issues/{issue_id}")
async def update_issue(issue_id: str, update: IssueUpdate, current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in ["municipal", "admin"]:
        raise HTTPException(status_code=403, detail="Only municipal workers can update issues")
    
    update_data = {k: v for k, v in update.dict().items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc)
    
    result = await db.issues.update_one(
        {"id": issue_id},
        {"$set": update_data}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Issue not found")
    
    return {"message": "Issue updated successfully"}

@api_router.delete("/issues/{issue_id}")
async def delete_issue(issue_id: str, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Only admins can delete issues")
    
    result = await db.issues.delete_one({"id": issue_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Issue not found")
    
    return {"message": "Issue deleted successfully"}

# ==================== COMMENT ENDPOINTS ====================
@api_router.post("/issues/{issue_id}/comments")
async def create_comment(issue_id: str, comment: CommentCreate, current_user: dict = Depends(get_current_user)):
    import uuid
    comment_doc = {
        "id": str(uuid.uuid4()),
        "issue_id": issue_id,
        "user_id": current_user["id"],
        "user_name": current_user["name"],
        "text": comment.text,
        "created_at": datetime.now(timezone.utc)
    }
    await db.comments.insert_one(comment_doc)
    
    return {
        **comment_doc,
        "created_at": comment_doc["created_at"].isoformat()
    }

@api_router.get("/issues/{issue_id}/comments")
async def get_comments(issue_id: str):
    comments = await db.comments.find({"issue_id": issue_id}, {"_id": 0}).sort("created_at", -1).to_list(100)
    for comment in comments:
        if isinstance(comment.get("created_at"), datetime):
            comment["created_at"] = comment["created_at"].isoformat()
    return comments

# ==================== VOICE TRANSCRIPTION ====================
@api_router.post("/voice/transcribe")
async def transcribe_voice(file: UploadFile = File(...), current_user: dict = Depends(get_current_user)):
    try:
        audio_data = await file.read()
        
        # Create a temporary file-like object
        import io
        audio_file = io.BytesIO(audio_data)
        audio_file.name = file.filename
        
        response = await stt.transcribe(
            file=audio_file,
            model="whisper-1",
            response_format="json"
        )
        
        return {"text": response.text}
    except Exception as e:
        logger.error(f"Voice transcription error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Transcription failed: {str(e)}")

# ==================== GAMIFICATION ENDPOINTS ====================
@api_router.get("/gamification/leaderboard")
async def get_leaderboard():
    users = await db.users.find(
        {"role": "citizen"},
        {"_id": 0, "password_hash": 0}
    ).sort("points", -1).limit(50).to_list(50)
    
    leaderboard = []
    for user in users:
        issues_count = await db.issues.count_documents({"created_by": user["id"]})
        leaderboard.append({
            "user_id": user["id"],
            "name": user["name"],
            "points": user.get("points", 0),
            "badges": user.get("badges", []),
            "issues_reported": issues_count
        })
    
    return leaderboard

@api_router.get("/gamification/my-stats")
async def get_my_stats(current_user: dict = Depends(get_current_user)):
    issues_count = await db.issues.count_documents({"created_by": current_user["id"]})
    resolved_count = await db.issues.count_documents({
        "created_by": current_user["id"],
        "status": "resolved"
    })
    
    return {
        "points": current_user.get("points", 0),
        "badges": current_user.get("badges", []),
        "issues_reported": issues_count,
        "issues_resolved": resolved_count
    }

# ==================== CATEGORIES ====================
@api_router.get("/categories")
async def get_categories():
    return [
        {"id": "pothole", "name": "Pothole", "icon": "RoadHorizon"},
        {"id": "garbage", "name": "Garbage", "icon": "Trash"},
        {"id": "streetlight", "name": "Street Light", "icon": "Lightbulb"},
        {"id": "sewage", "name": "Sewage", "icon": "Drop"},
        {"id": "water", "name": "Water Supply", "icon": "FaucetSimple"},
        {"id": "electrical", "name": "Electrical", "icon": "Lightning"},
        {"id": "road", "name": "Road Damage", "icon": "Warning"},
        {"id": "park", "name": "Park Maintenance", "icon": "Tree"},
        {"id": "noise", "name": "Noise Pollution", "icon": "SpeakerHigh"},
        {"id": "other", "name": "Other", "icon": "DotsThree"}
    ]

# ==================== ADMIN SEEDING ====================
@app.on_event("startup")
async def seed_admin():
    import uuid
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@fixmyspot.com")
    admin_password = os.environ.get("ADMIN_PASSWORD", "admin123")
    
    existing = await db.users.find_one({"email": admin_email})
    admin_id = str(existing["_id"]) if existing else str(uuid.uuid4())
    
    if existing is None:
        hashed = hash_password(admin_password)
        await db.users.insert_one({
            "id": admin_id,
            "email": admin_email,
            "password_hash": hashed,
            "name": "Admin",
            "role": "admin",
            "points": 0,
            "badges": [],
            "created_at": datetime.now(timezone.utc)
        })
        logger.info(f"Admin user created: {admin_email}")
    elif not verify_password(admin_password, existing["password_hash"]):
        await db.users.update_one(
            {"email": admin_email},
            {"$set": {"password_hash": hash_password(admin_password)}}
        )
        logger.info("Admin password updated")
    
    # Create test credentials file
    Path("/app/memory").mkdir(exist_ok=True)
    with open("/app/memory/test_credentials.md", "w") as f:
        f.write("# Test Credentials for FIX MY SPOT\n\n")
        f.write("## Admin Account\n")
        f.write(f"- Email: {admin_email}\n")
        f.write(f"- Password: {admin_password}\n")
        f.write(f"- Role: admin\n\n")
        f.write("## Test Citizen Account\n")
        f.write("- Email: citizen@test.com\n")
        f.write("- Password: test123\n")
        f.write("- Role: citizen\n\n")
        f.write("## Test Municipal Account\n")
        f.write("- Email: municipal@test.com\n")
        f.write("- Password: test123\n")
        f.write("- Role: municipal\n\n")
        f.write("## Auth Endpoints\n")
        f.write("- POST /api/auth/register\n")
        f.write("- POST /api/auth/login\n")
        f.write("- POST /api/auth/logout\n")
        f.write("- GET /api/auth/me\n")
        f.write("- POST /api/auth/refresh\n")
    
    # Create indexes
    await db.users.create_index("email", unique=True)
    await db.login_attempts.create_index("identifier")
    logger.info("Database indexes created")

# Include router
app.include_router(api_router)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.environ.get("FRONTEND_URL", "http://localhost:3000")],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
