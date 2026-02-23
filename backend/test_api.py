import requests

# Test the /analyze endpoint
url = "http://localhost:8000/api/v1/analyze"

# Sample job description
job_description = "We are looking for a Python developer with experience in FastAPI, React, and machine learning."

# Use the sample_resume.docx file as a sample resume (valid DOCX file)
with open("backend/sample_resume.docx", "rb") as f:
    files = {"resume": ("sample_resume.docx", f, "application/vnd.openxmlformats-officedocument.wordprocessingml.document")}
    data = {"job_description": job_description}

    try:
        response = requests.post(url, files=files, data=data)
        print(f"Status Code: {response.status_code}")
        if response.status_code == 200:
            result = response.json()
            print("Response:")
            print(f"Skill Match Score: {result.get('skillMatchScore', 'N/A')}%")
            print(f"Job Title: {result.get('jobTitle', 'N/A')}")
            print(f"Years Experience: {result.get('yearsExperience', 'N/A')}")
            print(f"Strengths: {result.get('strengths', [])}")
            print(f"Weaknesses: {result.get('weaknesses', [])}")
            print("✅ Backend API test passed!")
        else:
            print(f"Error: {response.text}")
            print("❌ Backend API test failed!")
    except Exception as e:
        print(f"Request failed: {e}")
        print("❌ Backend API test failed!")
