# CareHub patient experience

Follow-up call log and dashboard for CareHub home hospital (Cairo and Alexandria).
Staff log patient follow-up calls; the dashboard shows satisfaction, trends by day, week or month,
complaints by department, and a ranked issues report.

The app runs as a Google Apps Script web app. All data lives in a Google Sheet, not in this repository.

## Files

| File | Where it goes |
|---|---|
| `apps-script/Code.gs` | Apps Script project, file `Code.gs` |
| `apps-script/Index.html` | Apps Script project, HTML file named `Index` |

## Google Sheet

The sheet needs four tabs with these header rows:

- **Records**: ID, Survey date, City, Area, Patient name, Contact number, Service, Service detail, Outcome, Complaint category, Department, Specific issue, Patient comment, Staff mentioned, Escalated, Admission, Discharge, Updated at
- **Actions**: ID, Problem, Complaint category, Specific issue, Department, Responsible, Status, Due date, Corrective action, Preventive action
- **Plans**: Issue key, Issue, Reason, Solution, Time needed, Updated at
- **Heads**: Department ID, Department, Head responsible

Set `SHEET_ID` at the top of `Code.gs` to the sheet's ID.

## Deploy

1. In the sheet: Extensions > Apps Script. Paste `Code.gs`, add an HTML file named `Index` and paste `Index.html`. Save.
2. Deploy > New deployment > Web app.
   - Execute as: User accessing the web app
   - Who has access: Anyone with Google account
3. Share the sheet (Editor) with each team member. Only people with access to the sheet can see the data.

To publish code changes: Deploy > Manage deployments > Edit > Version: New version > Deploy. The link stays the same.

## Privacy

Patient names and phone numbers are stored only in the Google Sheet. Do not commit exports of the sheet, CSV downloads, or the standalone HTML version (it embeds patient data) to this repository.
