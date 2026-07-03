# BrainScan Prototype

BrainScan Prototype is a full-stack Brain MRI Analysis and Visualization web app built with FastAPI + React.
It uses classical image processing only (no AI/ML models) to preprocess MRI scans, detect suspicious regions,
extract slices, visualize findings, and generate a downloadable PDF report.

## Important Disclaimer

This software is a prototype for educational and research use only.
It is not a clinical diagnostic tool and must not be used for clinical decision-making.
All findings require review by a licensed radiologist or qualified medical professional.

## Features

- Upload MRI files: PNG, JPG, DICOM (.dcm), NIfTI (.nii/.nii.gz)
- Preprocess images: grayscale conversion, Gaussian blur, CLAHE
- Suspicious region detection via thresholding + contour analysis
- Highlighted overlays with contours and bounding boxes
- Axial/coronal/sagittal slice extraction
- Optional simplified 3D preview (DICOM/NIfTI)
- Structured PDF report generation

## Project Structure

- backend: FastAPI API, processing services, report generation
- frontend: React + Vite UI with routing, upload flow, results dashboard, report view

## Backend Setup

1. Open terminal and move to backend:

   ```bash
   cd brain-mri-prototype/backend
   ```

2. Create virtual environment:

   ```bash
   python -m venv venv
   ```

3. Activate environment:

   Windows PowerShell:

   ```bash
   .\venv\Scripts\Activate.ps1
   ```

   macOS/Linux:

   ```bash
   source venv/bin/activate
   ```

4. Install dependencies:

   ```bash
   pip install -r requirements.txt
   ```

5. Run FastAPI server:

   ```bash
   uvicorn main:app --reload --host 0.0.0.0 --port 8000
   ```

6. API endpoints:

- API base: http://localhost:8000/api
- Health: http://localhost:8000/health
- Swagger docs: http://localhost:8000/docs

## Frontend Setup

1. Open another terminal and move to frontend:

   ```bash
   cd brain-mri-prototype/frontend
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Start dev server:

   ```bash
   npm run dev
   ```

4. Open app:

- Frontend: http://localhost:5173

## User Flow

1. Home page: review workflow and disclaimer
2. Upload page: select or drag MRI file
3. Processing page: pipeline steps animate while backend processes scan
4. Results page: inspect original/highlighted images, region cards, slices, optional 3D
5. Report page: view report summary and download PDF

## API Summary

- POST /api/upload
- POST /api/process/{scan_id}
- GET /api/results/{scan_id}
- GET /api/report/{scan_id}

## Prototype Limitations

- Not a medical device and not clinically validated
- Classical image processing only, no ML-based segmentation
- Higher false positive risk with threshold-driven detection
- Volumetric scans are analyzed using representative slices in this prototype
- Session-based storage only, no persistent user data management
