from typing import Protocol
from pydantic import BaseModel, Field


class Health(BaseModel):
    status: str


class Period(BaseModel):
    client_id: str = Field(min_length=1)
    month: str = Field(pattern=r"^\d{4}-(0[1-9]|1[0-2])$")


class Snapshot(Period):
    metrics: dict[str, float | None]
    warnings: list[str]


class Connector(Protocol):
    def fetch(self, period: Period) -> list[dict]: ...


class Reporting(Protocol):
    def normalize(self, rows: list[dict], period: Period) -> Snapshot: ...
    def narrative(self, snapshot: Snapshot, notes: list[str]) -> list[dict]: ...
    def verify(self, snapshot: Snapshot, claims: list[dict]) -> list[str]: ...
    def approve(self, version: str, reviewer: str) -> bool: ...
    def render(self, approved_version: str) -> bytes: ...


def change(current: float | None, previous: float | None) -> float | None:
    if current is None or not previous:
        return None
    return (current - previous) / previous * 100
