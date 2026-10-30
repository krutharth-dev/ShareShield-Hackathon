from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_health():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_reject_unsupported_file():
    response = client.post(
        "/v1/analyze",
        files=[("files", ("notes.exe", b"not executable", "application/octet-stream"))]
    )
    assert response.status_code == 415


def test_upload_pdf_extract_and_redact_by_finding_id(tmp_path, monkeypatch):
    import fitz
    from app import main
    from app.contracts.schemas import Finding, Region

    monkeypatch.setattr(main, "storage", main.JobStorage(tmp_path))
    class FakeDetector:
        def detect(self, extracted_content, file_id):
            return [Finding(
                finding_id="finding-email-001",
                category="EMAIL",
                confidence=0.99,
                text="test@example.test",
                location=Region(page=0, x0=45, y0=60, x1=220, y1=90),
            )]
    monkeypatch.setattr(main, "detector", FakeDetector())

    pdf = fitz.open()
    page = pdf.new_page()
    page.insert_text((50, 80), "Synthetic test@example.test")
    payload = pdf.tobytes()
    pdf.close()

    uploaded = client.post(
        "/v1/analyze",
        files=[("files", ("sample.pdf", payload, "application/pdf"))]
    )
    assert uploaded.status_code == 200, uploaded.text
    data = uploaded.json()
    file_id = data["files"][0]["file_id"]
    assert data["files"][0]["findings"][0]["finding_id"] == "finding-email-001"

    rejected = client.post("/v1/redact", json={
        "job_id": data["job_id"],
        "selections": [{"file_id": file_id, "finding_ids": ["forged-id"]}]
    })
    assert rejected.status_code == 422

    redacted = client.post("/v1/redact", json={
        "job_id": data["job_id"],
        "selections": [{"file_id": file_id, "finding_ids": ["finding-email-001"]}]
    })
    assert redacted.status_code == 200, redacted.text
    download = client.get(f"/v1/files/{data['job_id']}/{file_id}/output")
    assert download.status_code == 200
    result = fitz.open(stream=download.content, filetype="pdf")
    assert "test@example.test" not in "".join(page.get_text() for page in result)
    result.close()


def test_redaction_rejected_when_detector_not_configured(tmp_path, monkeypatch):
    import fitz
    from app import main

    monkeypatch.setattr(main, "storage", main.JobStorage(tmp_path))
    monkeypatch.setattr(main, "detector", None)
    pdf = fitz.open()
    pdf.new_page()
    payload = pdf.tobytes()
    pdf.close()
    uploaded = client.post("/v1/analyze", files=[("files", ("sample.pdf", payload, "application/pdf"))])
    data = uploaded.json()
    response = client.post("/v1/redact", json={
        "job_id": data["job_id"],
        "selections": [{"file_id": data["files"][0]["file_id"], "finding_ids": ["anything"]}]
    })
    assert response.status_code == 409
