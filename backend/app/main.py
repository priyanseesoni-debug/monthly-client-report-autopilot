from fastapi import FastAPI
from app.api.routes import router
app = FastAPI(title="ReportPilot")
app.include_router(router)
