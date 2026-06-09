# Jaishil Tally Automation Suite

A professional automation suite designed to streamline data processing and reporting for Jaishil Sulphur & Chemical Industries. This tool consolidates complex Tally reports, drastically reducing manual data entry time.

## 🚀 Features
* **Report Consolidator**: Automatically process and consolidate Tally exports including:
    * Profit & Loss Statements (Consolidates branch data side-by-side)
    * Stock Valuation Reports
    * Slurry Production Records
    * Debtors Ageing Reports

## 🛠 Tech Stack
* **Frontend**: React.js with Tailwind CSS
* **Backend**: Flask (Python)
* **Data Processing**: Pandas, OpenPyXL

## 📂 Project Structure
* `app.py`: The main Flask server handling API requests and consolidation logic.
* `Jaishil-tally-automation-suite/`: Contains the React frontend application.
* `requirements.txt`: Project dependencies for cloud deployment.

## 🚀 Deployment
This application is designed to be deployed using a split-stack architecture:

1. **Backend**: Deploy on **Render** (or any WSGI-compatible cloud provider).
    * **Start Command**: `gunicorn app:app` (or standard Python environment start)
    * **Live URL**: `https://jaihsil-tally-automation-final.onrender.com`

2. **Frontend**: Deploy on **Vercel**.
    * **Root Directory**: `Jaishil-tally-automation-suite`
    * **Framework Preset**: Set to `Other` or `Vite` (Do NOT use `Flask`, which is Vercel's default auto-detect for the root repository).
    * **Environment Variable**: 
      * Add `VITE_API_URL` set to your live Render backend URL: `https://jaihsil-tally-automation-final.onrender.com`

## ⚙️ How to run locally (For Development)
1. **Backend**:
   ```bash
   pip install -r requirements.txt
   python app.py
   ```
   This will start the Flask server on `http://localhost:5000`.

2. **Frontend**:
   ```bash
   cd Jaishil-tally-automation-suite
   npm install
   npm run dev
   ```
   This will start the dev server on `http://localhost:8081`. By default, the frontend will connect to `http://localhost:5000` when running locally.

---
## ✍️ Author
* **Vighnaraj Kakade**