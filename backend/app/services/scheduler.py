"""Emit at most one simulated event per month across worker restarts."""
import time
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo
from sqlalchemy.dialects.postgresql import insert
from app.models.schema import tables, engine

while True:
    now = datetime.now(ZoneInfo("Asia/Kolkata"))
    if now.day == 3 and now.hour == 9:
        period = (now.replace(day=1) - timedelta(days=1)).strftime("%Y-%m")
        key = "simulation-" + period
        with engine.begin() as connection:
            row = insert(tables["reporting_jobs"]).values(id=key, job_key=key,
                reporting_period=period, status="Scheduled", current_stage="Simulation")
            if connection.execute(row.on_conflict_do_nothing()).rowcount:
                print("Proposed run", period, flush=True)
    time.sleep(60)
