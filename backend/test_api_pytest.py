import requests
import pytest

@pytest.fixture
def base_url():
    return "http://localhost:8000/api/v1/analyze"

@pytest.fixture
def job_description():
    # Adjusted to be at least 50 characters as required by API validation
    return "We are looking for a Python developer with experience in FastAPI, React, and machine learning. This role requires strong skills."

def test_analyze_endpoint(base_url, job_description):
    with open("sample_resume.docx", "rb") as f:
        files = {"resume": ("sample_resume.docx", f, "application/vnd.openxmlformats-officedocument.wordprocessingml.document")}
        data = {"job_description": job_description}

        response = requests.post(base_url, files=files, data=data)
        assert response.status_code == 200, f"Unexpected status code: {response.status_code}"

        result = response.json()
        assert "skillMatchScore" in result
        assert "jobTitle" in result
        assert "yearsExperience" in result
        assert "strengths" in result
        assert "weaknesses" in result
