"""Initial PostgreSQL schema. Columns carrying versioned content use JSON."""
import os
from sqlalchemy import (Column, Table, MetaData, Text, Numeric, Integer, DateTime,
                        JSON, Boolean, ForeignKey, UniqueConstraint, create_engine, func)

engine = create_engine(os.getenv("DATABASE_URL", "sqlite://"))
metadata = MetaData()
tables = metadata.tables


def model(name, fields, refs=None, unique=None):
    columns = [Column("id", Text, primary_key=True),
               Column("created_at", DateTime(timezone=True), server_default=func.now())]
    for key in fields.split():
        col, _, code = key.partition(":")
        kind = {"n": Numeric, "j": JSON, "i": Integer, "t": DateTime(timezone=True),
                "b": Boolean}.get(code, Text)
        columns.append(Column(col, kind))
    for col, target in (refs or {}).items():
        columns.append(Column(col, Text, ForeignKey(target+".id")))
    if unique:
        columns.append(UniqueConstraint(*unique.split()))
    Table(name, metadata, *columns)


client = {"client_id": "clients"}
version = {"report_version_id": "report_versions"}
model("users", "name email role", unique="email")
model("clients", "name industry website business_objectives reporting_currency reporting_timezone", {"account_manager_id":"users"})
model("data_sources", "source_type connection_status source_reference last_sync_at:t configuration:j", client)
model("source_imports", "digest raw_reference quality:j", {"data_source_id":"data_sources"})
model("monthly_metrics", "reporting_period metric_key metric_value:n unit currency quality_status source_reference", {**client,"data_source_id":"data_sources","import_id":"source_imports"})
model("reports", "reporting_period current_version:i status", client, "client_id reporting_period")
model("notes", "reporting_period content visibility required:b updated_at:t", {**client,"author_id":"users"})
model("metric_snapshots", "reporting_period verified_metrics:j data_quality_summary:j", client)
model("report_versions", "version:i narrative:j note_snapshot:j reason", {"report_id":"reports","metric_snapshot_id":"metric_snapshots","created_by":"users"}, "report_id version")
model("approvals", "status comments approved_at:t acknowledged:j", {**version,"approved_by":"users"})
model("verification_results", "metric_reference expected_value:n detected_value:n status failure_reason", version)
model("claim_references", "metric_key sentence unit", version)
model("reporting_jobs", "reporting_period status current_stage retry_count:i started_at:t completed_at:t job_key", client,"job_key")
model("execution_logs", "stage message", {"job_id":"reporting_jobs"})
model("audit_logs", "action payload:j", {"user_id":"users"})
model("export_history", "reference requested_at:t", version)
