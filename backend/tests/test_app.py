from datetime import datetime, time

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.database import Base, get_db
from app.ics import _fold
from app.main import app
from app.schedule import build_schedule

COURSE = {
    "drug": "Амоксициллин",
    "dose": "500 мг",
    "food": "after",
    "notes": "Запивать водой; не молоком",
    "days": 7,
    "times": ["07:00", "15:00", "23:00"],
    "first_dose": "2026-12-15T15:00",
}


@pytest.fixture
def client(tmp_path):
    engine = create_engine(
        f"sqlite:///{tmp_path / 'test.db'}", connect_args={"check_same_thread": False}
    )
    Base.metadata.create_all(engine)

    def override():
        with Session(engine) as db:
            yield db

    app.dependency_overrides[get_db] = override
    yield TestClient(app)
    app.dependency_overrides.clear()
    engine.dispose()


def test_schedule_keeps_full_length_when_started_midday():
    doses = build_schedule(datetime(2026, 12, 15, 15), [time(23), time(7), time(15)], 7)
    assert len(doses) == 21
    assert doses[0] == datetime(2026, 12, 15, 15)
    assert doses[2] == datetime(2026, 12, 16, 7)
    assert doses[-1] == datetime(2026, 12, 22, 7)


def test_schedule_crosses_year_boundary():
    doses = build_schedule(datetime(2026, 12, 31, 21), [time(9), time(21)], 1)
    assert doses == [datetime(2026, 12, 31, 21), datetime(2027, 1, 1, 9)]


def test_create_and_list(client):
    created = client.post("/api/courses", json=COURSE)
    assert created.status_code == 201
    course = client.get("/api/courses").json()[0]
    assert course == created.json()
    assert len(course["doses"]) == 21
    assert {d["status"] for d in course["doses"]} == {"pending"}


def test_course_already_in_progress(client):
    body = {**COURSE, "taken_before": "2026-12-16T15:00"}
    doses = client.post("/api/courses", json=body).json()["doses"]
    assert [d["status"] for d in doses[:4]] == ["taken", "taken", "taken", "pending"]
    assert doses[0]["taken_at"] == doses[0]["scheduled_at"]


@pytest.mark.parametrize(
    "bad",
    [
        {"drug": "   "},
        {"days": 0},
        {"days": 61},
        {"times": []},
        {"times": ["15:00", "15:00"]},
        {"first_dose": "2026-12-15T10:00"},
        {"first_dose": "9999-12-31T15:00"},
        {"food": "never"},
    ],
)
def test_invalid_course_is_rejected(client, bad):
    assert client.post("/api/courses", json={**COURSE, **bad}).status_code == 422
    assert client.get("/api/courses").json() == []


def test_dose_lifecycle(client):
    dose = client.post("/api/courses", json=COURSE).json()["doses"][0]
    url = f"/api/doses/{dose['id']}"

    snoozed = client.put(url, json={"status": "pending", "snoozed_until": "2026-12-15T15:10"})
    assert snoozed.json()["snoozed_until"] == "2026-12-15T15:10"

    taken = client.put(url, json={"status": "taken", "taken_at": "2026-12-15T15:12"}).json()
    assert (taken["status"], taken["taken_at"], taken["snoozed_until"]) == (
        "taken", "2026-12-15T15:12", None,
    )

    undone = client.put(url, json={"status": "pending"}).json()
    assert (undone["status"], undone["taken_at"]) == ("pending", None)

    assert client.put(url, json={"status": "taken"}).status_code == 422
    assert client.put("/api/doses/999", json={"status": "skipped"}).status_code == 404


def test_update_stop_and_delete(client):
    course = client.post("/api/courses", json=COURSE).json()
    url = f"/api/courses/{course['id']}"
    changed = client.patch(url, json={"dose": "250 мг", "notes": "", "stopped": True}).json()
    assert (changed["dose"], changed["notes"], changed["stopped"]) == ("250 мг", "", True)
    assert changed["drug"] == COURSE["drug"]
    assert client.patch(url, json={"stopped": False}).json()["stopped"] is False

    assert client.delete(url).status_code == 204
    assert client.get("/api/courses").json() == []
    assert client.put(f"/api/doses/{course['doses'][0]['id']}", json={"status": "skipped"}).status_code == 404
    assert client.delete(url).status_code == 404
    assert client.patch(url, json={"dose": "1"}).status_code == 404


def test_calendar_contains_only_pending(client):
    course = client.post("/api/courses", json={**COURSE, "taken_before": "2026-12-16T00:00"}).json()
    response = client.get(f"/api/courses/{course['id']}/calendar.ics")
    assert response.headers["content-type"].startswith("text/calendar")
    text = response.text.replace("\r\n ", "")
    assert text.count("BEGIN:VEVENT") == text.count("BEGIN:VALARM") == 19
    assert "DTSTART:20261216T070000\r\n" in text
    assert "DESCRIPTION:Запивать водой\\; не молоком" in text
    assert all(len(line.encode()) <= 75 for line in response.text.split("\r\n"))


def test_fold_is_lossless():
    line = "SUMMARY:" + "Ж" * 100
    assert _fold(line).replace("\r\n ", "") == line


def test_health(client):
    assert client.get("/api/health").json() == {"status": "ok"}
