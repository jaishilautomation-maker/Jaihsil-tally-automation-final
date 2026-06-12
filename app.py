from flask import Flask, request, send_file, jsonify
from flask_cors import CORS
import openpyxl
import io
import re
import os
import tempfile


app = Flask(__name__)
# Expose Content-Disposition so React can read the new file names
CORS(app, expose_headers=["Content-Disposition"]) 

# ==========================================
# 1. HELPER FUNCTIONS (Consolidator)
# ==========================================
def parse_value(val):
    if val is None: return 0.0
    if isinstance(val, (int, float)): return float(val)
    val_str = str(val).strip().replace(',', '')
    if val_str in ['', '-']: return 0.0
    if val_str.startswith('(') and val_str.endswith(')'):
        val_str = '-' + val_str[1:-1]
    try: return float(val_str)
    except ValueError: return 0.0

def is_numeric_cell(val):
    """Checks if a cell actually contains a math value, ignoring words."""
    if val is None: return False
    if isinstance(val, (int, float)): return True
    val_str = str(val).strip().replace(',', '')
    if val_str in ['-', '']: return False
    if val_str.startswith('(') and val_str.endswith(')'):
        val_str = '-' + val_str[1:-1]
    try: 
        float(val_str)
        return True
    except ValueError: 
        return False

def categorize_stock_item(name):
    n = str(name).lower()
    if "semi" in n and "finish" in n: return "Semi Finished Goods"
    if "finish" in n: return "Finished Goods"
    if "packing" in n: return "Packing Material"
    if "raw" in n: return "Raw Material"
    if "lab" in n and "chemical" in n: return "Lab Chemicals"
    if "chemical" in n: return "Chemicals"
    return None

# ==========================================
# 2. PROCESSORS (Consolidator)
# ==========================================

def process_pnl(workbook, sheet):
    from openpyxl.styles import Font
    from openpyxl.utils import get_column_letter
    import copy  # Allows us to clone cell styles perfectly

    print("Detected: Profit & Loss File. Processing...")
    
    # Find the first completely empty column at the far right
    target_col = sheet.max_column + 1
    while True:
        is_empty = True
        for r in range(1, min(20, sheet.max_row + 1)):
            if sheet.cell(row=r, column=target_col).value is not None:
                is_empty = False
                break
        if is_empty:
            break
        target_col += 1

    bold_font = Font(bold=True)
    
    # Reference the styling of the column right next to our new one
    ref_header_2 = sheet.cell(row=2, column=target_col - 1)
    ref_header_3 = sheet.cell(row=3, column=target_col - 1)
    
    # Add Headers for the new column and clone the borders/alignment
    c_head2 = sheet.cell(row=2, column=target_col, value="Consolidated Total")
    c_head2.font = bold_font
    if ref_header_2.alignment: c_head2.alignment = copy.copy(ref_header_2.alignment)
    if ref_header_2.border: c_head2.border = copy.copy(ref_header_2.border)
    if ref_header_2.fill: c_head2.fill = copy.copy(ref_header_2.fill)
    
    # Try to copy the date header from row 3 (e.g. "1-Apr-25 to 31-Mar-26")
    date_val = ""
    for c in range(2, target_col):
        val = sheet.cell(row=3, column=c).value
        if val and isinstance(val, str) and "to" in val.lower():
            date_val = val
            break
            
    if date_val:
        c_head3 = sheet.cell(row=3, column=target_col, value=date_val)
        c_head3.font = Font(italic=True)
        if ref_header_3.alignment: c_head3.alignment = copy.copy(ref_header_3.alignment)
        if ref_header_3.border: c_head3.border = copy.copy(ref_header_3.border)
        if ref_header_3.fill: c_head3.fill = copy.copy(ref_header_3.fill)

    # Iterate row by row and sum the branches horizontally
    for row_idx in range(4, sheet.max_row + 1):
        row_sum = 0.0
        has_number = False
        ref_cell = None
        
        for col_idx in range(2, target_col):
            cell = sheet.cell(row=row_idx, column=col_idx)
            val = cell.value
            
            if is_numeric_cell(val):
                num = parse_value(val)
                row_sum += num
                has_number = True
                # Grab the first number cell we find in this row to use as our style template
                if ref_cell is None:
                    ref_cell = cell
                    
        # If numbers were found in this row, print the total at the end
        if has_number:
            c_sum = sheet.cell(row=row_idx, column=target_col, value=row_sum)
            c_sum.number_format = '#,##0.00'
            
            # Smart-clone ALL formatting (Font, Alignment, Border, Fill) from the reference cell
            if ref_cell:
                if ref_cell.font: c_sum.font = copy.copy(ref_cell.font)
                if ref_cell.alignment: c_sum.alignment = copy.copy(ref_cell.alignment)
                if ref_cell.border: c_sum.border = copy.copy(ref_cell.border)
                if ref_cell.fill: c_sum.fill = copy.copy(ref_cell.fill)
                
    # Auto-adjust the new column width so numbers don't get cut off
    sheet.column_dimensions[get_column_letter(target_col)].width = 22

def process_debtors(workbook, sheet):
    from openpyxl.styles import Font, PatternFill, Border, Side
    from openpyxl.utils import get_column_letter
    
    target_buckets = ["Pending Bills", "< 90 days", "90 to 120 days", "120 to 180 days", "180 to 365 days", "> 365 days", "On Account"]
    bucket_mapping = {
        "pending bills": "Pending Bills", "< 30 days": "< 90 days", "30 to 60 days": "< 90 days", 
        "60 to 90 days": "< 90 days", "< 90 days": "< 90 days", "90 to 120 days": "90 to 120 days", 
        "120 to 180 days": "120 to 180 days", "180 to 365 days": "180 to 365 days", 
        "> 365 days": "> 365 days", "(>365 days)": "> 365 days", "on account": "On Account"
    }
    
    all_states_data = {}
    
    for sheet_name in workbook.sheetnames:
        if sheet_name.lower() == "summary": continue
        current_sheet = workbook[sheet_name]
        col_map = {}
        bucket_row = dr_cr_row = None
        
        for row in current_sheet.iter_rows(min_row=1, max_row=15, values_only=True):
            strs = [str(x).lower().strip() if x else "" for x in row]
            if "pending bills" in strs or any("days" in s for s in strs): bucket_row = row
            if "debit" in strs and "credit" in strs:
                dr_cr_row = row
                break
                
        if bucket_row and dr_cr_row:
            current_target = None
            for col_idx, (b_val, dc_val) in enumerate(zip(bucket_row, dr_cr_row)):
                if b_val and str(b_val).strip():
                    raw_bucket = str(b_val).strip().lower()
                    current_target = next((target for key, target in bucket_mapping.items() if key in raw_bucket), None)
                dc_str = str(dc_val).strip().lower()
                if current_target and dc_str in ["debit", "credit"]:
                    col_map[col_idx] = {"bucket": current_target, "type": dc_str}
        
        grand_total_row = next((row for row in current_sheet.iter_rows(values_only=True) if row[0] and isinstance(row[0], str) and "grand total" in row[0].lower()), None)
        
        if grand_total_row and col_map:
            sheet_totals = {b: {"debit": 0.0, "credit": 0.0} for b in target_buckets}
            for col_idx, mapping in col_map.items():
                if col_idx < len(grand_total_row):
                    sheet_totals[mapping["bucket"]][mapping["type"]] += parse_value(grand_total_row[col_idx])
            all_states_data[sheet_name] = sheet_totals
            
    if "Summary" in workbook.sheetnames: del workbook["Summary"]
    ws = workbook.create_sheet("Summary", 0) 
    
    bold, yellow, red_font, border = Font(bold=True), PatternFill(start_color="FFFF00", end_color="FFFF00", fill_type="solid"), Font(bold=True, color="FF0000"), Border(left=Side(style='thin'), right=Side(style='thin'), top=Side(style='thin'), bottom=Side(style='thin'))
    ws.cell(row=2, column=1, value="Particulars").font = bold
    ws.cell(row=2, column=1).border = ws.cell(row=3, column=1).border = border
    
    col_ptr = 2
    for b in target_buckets:
        c1 = ws.cell(row=2, column=col_ptr, value=b)
        c1.font, c1.border = bold, border
        ws.merge_cells(start_row=2, start_column=col_ptr, end_row=2, end_column=col_ptr+1)
        c_dr, c_cr = ws.cell(row=3, column=col_ptr, value="Debit"), ws.cell(row=3, column=col_ptr+1, value="Credit")
        c_dr.font, c_dr.border, c_cr.font, c_cr.border = bold, border, bold, border
        col_ptr += 2
        
    write_row = 4
    grand_totals = {b: {"debit": 0.0, "credit": 0.0} for b in target_buckets}
    
    for state, data in all_states_data.items():
        ws.cell(row=write_row, column=1, value=state).border = border
        c = 2
        for b in target_buckets:
            dr, cr = data[b]["debit"], data[b]["credit"]
            c_dr, c_cr = ws.cell(row=write_row, column=c, value=dr), ws.cell(row=write_row, column=c+1, value=cr)
            c_dr.border, c_dr.number_format, c_cr.border, c_cr.number_format = border, '#,##0.00', border, '#,##0.00'
            grand_totals[b]["debit"] += dr; grand_totals[b]["credit"] += cr
            c += 2
        write_row += 1
        
    c_tot = ws.cell(row=write_row, column=1, value="Total")
    c_tot.font, c_tot.fill, c_tot.border = bold, yellow, border
    c = 2
    for b in target_buckets:
        c_dr, c_cr = ws.cell(row=write_row, column=c, value=grand_totals[b]["debit"]), ws.cell(row=write_row, column=c+1, value=grand_totals[b]["credit"])
        c_dr.font, c_dr.fill, c_dr.border, c_dr.number_format = bold, yellow, border, '#,##0.00'
        c_cr.font, c_cr.fill, c_cr.border, c_cr.number_format = bold, yellow, border, '#,##0.00'
        c += 2
    write_row += 2
    
    c, c_net_row = 2, write_row
    for b in target_buckets:
        net = grand_totals[b]["debit"] - grand_totals[b]["credit"]
        c_net = ws.cell(row=c_net_row, column=c, value=net)
        c_net.font, c_net.border, c_net.number_format = red_font, border, '#,##0.00'
        c_net_yellow = ws.cell(row=c_net_row+2, column=c, value=net)
        c_net_yellow.font, c_net_yellow.fill, c_net_yellow.border, c_net_yellow.number_format = red_font, yellow, border, '#,##0.00'
        c += 2
        
    ws.column_dimensions['A'].width = 20
    for i in range(2, 16): ws.column_dimensions[get_column_letter(i)].width = 15

def process_stock(workbook, sheet):
    from openpyxl.styles import Font, PatternFill, Border, Side
    totals, col_part, col_op = {}, 0, -1
    in_table = False

    for row in sheet.iter_rows(values_only=True):
        row_strings = [str(x).lower().strip() if x else "" for x in row]
        if "opening balance" in row_strings and "closing balance" in row_strings:
            in_table, col_op, col_in, col_out, col_cl = True, row_strings.index("opening balance"), row_strings.index("inwards"), row_strings.index("outwards"), row_strings.index("closing balance")
            continue
            
        if in_table and col_op != -1:
            raw_name = row[col_part]
            if raw_name and isinstance(raw_name, str):
                if "Grand Total" in raw_name or raw_name.strip() == "": continue
                category = categorize_stock_item(raw_name)
                if category:
                    if category not in totals: totals[category] = [0.0, 0.0, 0.0, 0.0]
                    totals[category][0] += parse_value(row[col_op])
                    totals[category][1] += parse_value(row[col_in])
                    totals[category][2] += parse_value(row[col_out])
                    totals[category][3] += parse_value(row[col_cl])

    write_row = sheet.max_row + 3 
    yellow, bold, thin = PatternFill(start_color="FFFF00", end_color="FFFF00", fill_type="solid"), Font(bold=True), Border(left=Side(style='thin'), right=Side(style='thin'), top=Side(style='thin'), bottom=Side(style='thin'))
    sheet.cell(row=write_row, column=1, value="Stock Summary (Consolidated)").font = bold
    sheet.cell(row=write_row, column=1).fill = yellow
    write_row += 1

    for col_idx, h in enumerate(["Particulars", "Opening Balance", "Inwards", "Outwards", "Closing Balance"], 1):
        cell = sheet.cell(row=write_row, column=col_idx, value=h)
        cell.font, cell.fill, cell.border = bold, yellow, thin
    write_row += 1

    grand_totals = [0.0, 0.0, 0.0, 0.0]
    for category in sorted(totals.keys()):
        sheet.cell(row=write_row, column=1, value=category).fill = yellow
        sheet.cell(row=write_row, column=1).border = thin
        for i, val in enumerate(totals[category]):
            c_val = sheet.cell(row=write_row, column=i+2, value=val)
            c_val.fill, c_val.border, c_val.number_format = yellow, thin, '#,##0.00'
            grand_totals[i] += val
        write_row += 1

    c_gt = sheet.cell(row=write_row, column=1, value="Grand Total")
    c_gt.font, c_gt.fill, c_gt.border = bold, yellow, thin
    for i, val in enumerate(grand_totals):
        c_val = sheet.cell(row=write_row, column=i+2, value=val)
        c_val.font, c_val.fill, c_val.border, c_val.number_format = bold, yellow, thin, '#,##0.00'

    sheet.column_dimensions['A'].width = 30
    for col_letter in ['B', 'C', 'D', 'E']: sheet.column_dimensions[col_letter].width = 18

def process_slurry(workbook, sheet):
    from openpyxl.styles import Font, PatternFill, Border, Side
    
    # 1. Locate the columns dynamically
    col_particulars = 1 # default
    col_inwards = 6 # default
    col_outwards = 7 # default
    
    for row in sheet.iter_rows(min_row=1, max_row=20, values_only=True):
        row_strings = [str(x).lower().strip() if x else "" for x in row]
        if "particulars" in row_strings:
            col_particulars = row_strings.index("particulars")
        if "inwards" in row_strings:
            col_inwards = row_strings.index("inwards")
        if "outwards" in row_strings:
            col_outwards = row_strings.index("outwards")
            
    # 2. Find start row (after header row)
    start_row = 1
    for idx, row in enumerate(sheet.iter_rows(min_row=1, max_row=20, values_only=True), 1):
        row_strings = [str(x).lower().strip() if x else "" for x in row]
        if "particulars" in row_strings:
            start_row = idx + 2 # Skip the main header row and the "Quantity" row under it
            break
            
    # 3. Parse products
    main_totals = {}
    sub_totals = {}
    kg_items = [
        "DS 10-Sodium Ligno Sulphonate (New)", 
        "Gujmol DN", 
        "CHINA CLAY", 
        "Solvo Brown CRV",
        "BORRESPERSE N.A. (NEW)",
        "JSC22",
        "JSC27",
        "Gujmol DN Powder"
    ]
    
    for row in sheet.iter_rows(min_row=start_row, max_row=sheet.max_row, values_only=True):
        if len(row) <= max(col_particulars, col_inwards, col_outwards):
            continue
            
        particular_val = row[col_particulars]
        if not particular_val or not isinstance(particular_val, str):
            continue
            
        particular = particular_val.strip()
        # Filter out rows that are column headers, section dividers, or vouchers
        if particular.lower() in ['date', 'particulars', 'vch type', 'vch no.', 'inwards', 'outwards', 'quantity', 'grand total', 'total']:
            continue
        if particular.startswith("SL/") or "Slurry Production" in particular:
            continue
            
        # Determine quantity and which column it came from
        inwards_val = row[col_inwards]
        outwards_val = row[col_outwards]
        
        is_main = False
        raw_qty = None
        
        if inwards_val is not None:
            raw_qty = inwards_val
            is_main = True
        elif outwards_val is not None:
            raw_qty = outwards_val
            is_main = False
            
        if raw_qty is None:
            continue
            
        # Parse quantity and unit
        quantity = 0.0
        unit = None
        if isinstance(raw_qty, (int, float)):
            quantity = float(raw_qty)
        else:
            val_str = str(raw_qty).strip().lower().replace(',', '')
            match = re.match(r"^([-+]?\d*\.\d+|\d+)\s*(kgs?|tons?|mt)?$", val_str)
            if match:
                quantity = float(match.group(1))
                unit = match.group(2)
                
        if quantity <= 0:
            continue
            
        # Convert kgs to tons (MT)
        if unit in ['kg', 'kgs'] or any(kg_item in particular for kg_item in kg_items):
            quantity = quantity / 1000.0
            
        # Add to corresponding dictionary
        if is_main:
            if particular in main_totals:
                main_totals[particular] += quantity
            else:
                main_totals[particular] = quantity
        else:
            if particular in sub_totals:
                sub_totals[particular] += quantity
            else:
                sub_totals[particular] = quantity

    # 4. Generate the Summary sheet
    if "Summary" in workbook.sheetnames:
        del workbook["Summary"]
    summary_sheet = workbook.create_sheet("Summary", 0) # Place it first
    
    # Styles
    font_title = Font(name="Calibri", size=14, bold=True)
    font_section = Font(name="Calibri", size=12, bold=True)
    font_header = Font(name="Calibri", size=11, bold=True)
    font_bold = Font(name="Calibri", size=11, bold=True)
    font_regular = Font(name="Calibri", size=11)
    
    fill_header = PatternFill(start_color="FFF2CC", end_color="FFF2CC", fill_type="solid") # Soft yellow
    fill_total = PatternFill(start_color="FFE699", end_color="FFE699", fill_type="solid")  # Darker soft yellow/gold
    
    border_thin = Border(
        left=Side(style='thin', color='BFBFBF'), 
        right=Side(style='thin', color='BFBFBF'), 
        top=Side(style='thin', color='BFBFBF'), 
        bottom=Side(style='thin', color='BFBFBF')
    )
    border_total = Border(
        left=Side(style='thin', color='000000'), 
        right=Side(style='thin', color='000000'), 
        top=Side(style='thin', color='000000'), 
        bottom=Side(style='double', color='000000') # Standard accounting double underline
    )

    # Title
    summary_sheet.cell(row=1, column=1, value="Slurry Production Summary").font = font_title
    summary_sheet.row_dimensions[1].height = 25
    
    write_row = 3
    
    # --- TABLE 1: MAIN PRODUCTS ---
    summary_sheet.cell(row=write_row, column=1, value="Main Product Summary").font = font_section
    write_row += 1
    
    h1 = summary_sheet.cell(row=write_row, column=1, value="Particulars")
    h2 = summary_sheet.cell(row=write_row, column=2, value="Total Quantity (MT)")
    h1.font = h2.font = font_header
    h1.fill = h2.fill = fill_header
    h1.border = h2.border = border_thin
    write_row += 1
    
    main_start_row = write_row
    for item_name, total_qty in sorted(main_totals.items()):
        c1 = summary_sheet.cell(row=write_row, column=1, value=item_name)
        c2 = summary_sheet.cell(row=write_row, column=2, value=round(total_qty, 4))
        c1.font = c2.font = font_regular
        c1.border = c2.border = border_thin
        c2.number_format = '#,##0.000'
        write_row += 1
        
    main_end_row = write_row - 1
    
    # Main Total Row
    c_tot_label = summary_sheet.cell(row=write_row, column=1, value="Total Main Products")
    c_tot_label.font = font_bold
    c_tot_label.border = border_total
    c_tot_label.fill = fill_total
    
    if main_end_row >= main_start_row:
        c_tot_val = summary_sheet.cell(row=write_row, column=2, value=f"=SUM(B{main_start_row}:B{main_end_row})")
    else:
        c_tot_val = summary_sheet.cell(row=write_row, column=2, value=0.0)
    c_tot_val.font = font_bold
    c_tot_val.border = border_total
    c_tot_val.fill = fill_total
    c_tot_val.number_format = '#,##0.000'
    
    write_row += 3 # Leave space between tables
    
    # --- TABLE 2: SUB PRODUCTS ---
    summary_sheet.cell(row=write_row, column=1, value="Sub Product Summary (Ingredients / Raw Materials)").font = font_section
    write_row += 1
    
    h1 = summary_sheet.cell(row=write_row, column=1, value="Particulars")
    h2 = summary_sheet.cell(row=write_row, column=2, value="Total Quantity (MT)")
    h1.font = h2.font = font_header
    h1.fill = h2.fill = fill_header
    h1.border = h2.border = border_thin
    write_row += 1
    
    sub_start_row = write_row
    for item_name, total_qty in sorted(sub_totals.items()):
        c1 = summary_sheet.cell(row=write_row, column=1, value=item_name)
        c2 = summary_sheet.cell(row=write_row, column=2, value=round(total_qty, 4))
        c1.font = c2.font = font_regular
        c1.border = c2.border = border_thin
        c2.number_format = '#,##0.000'
        write_row += 1
        
    sub_end_row = write_row - 1
    
    # Sub Total Row
    c_tot_label_sub = summary_sheet.cell(row=write_row, column=1, value="Total Sub Products")
    c_tot_label_sub.font = font_bold
    c_tot_label_sub.border = border_total
    c_tot_label_sub.fill = fill_total
    
    if sub_end_row >= sub_start_row:
        c_tot_val_sub = summary_sheet.cell(row=write_row, column=2, value=f"=SUM(B{sub_start_row}:B{sub_end_row})")
    else:
        c_tot_val_sub = summary_sheet.cell(row=write_row, column=2, value=0.0)
    c_tot_val_sub.font = font_bold
    c_tot_val_sub.border = border_total
    c_tot_val_sub.fill = fill_total
    c_tot_val_sub.number_format = '#,##0.000'

    # Auto-adjust column widths
    summary_sheet.column_dimensions['A'].width = 45
    summary_sheet.column_dimensions['B'].width = 25


# ==========================================
# 3. ENDPOINT 1: REPORT CONSOLIDATOR
# ==========================================
@app.route('/api/process', methods=['POST'])
def handle_process():
    if 'file' not in request.files:
        return jsonify({'error': 'No file uploaded'}), 400
        
    file = request.files['file']
    if file.filename == '':
        return jsonify({'error': 'Empty file selected'}), 400

    try:
        workbook = openpyxl.load_workbook(file)
        sheet = workbook.active
        
        # --- THE "BRAIN" ---
        file_type = "UNKNOWN"
        for row in sheet.iter_rows(min_row=1, max_row=20, values_only=True):
            row_strings = [str(x).lower().strip() if x else "" for x in row]
            
            # Check for P&L
            if any("profit & loss" in s for s in row_strings) or any("trading account" in s for s in row_strings):
                file_type = "PNL"
                break
            if "sundry debtors" in row_strings or "pending bills" in row_strings:
                file_type = "DEBTORS"
                break
            if "opening balance" in row_strings and "closing balance" in row_strings:
                file_type = "STOCK"
                break
            if "vch type" in row_strings or "vch no." in row_strings:
                file_type = "SLURRY"
                break

        # Process based on detected type
        if file_type == "PNL": process_pnl(workbook, sheet)
        elif file_type == "DEBTORS": process_debtors(workbook, sheet)
        elif file_type == "STOCK": process_stock(workbook, sheet)
        elif file_type == "SLURRY": process_slurry(workbook, sheet)
        else:
            return jsonify({'error': 'Unrecognized Tally format. Must be P&L, Debtors, Stock Valuation, or Slurry.'}), 400

        # Save to memory and return
        out_stream = io.BytesIO()
        workbook.save(out_stream)
        out_stream.seek(0)
        
        new_filename = file.filename.replace('.xlsx', f'_{file_type}_Processed.xlsx')
        return send_file(out_stream, as_attachment=True, download_name=new_filename, mimetype='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')

    except Exception as e:
        return jsonify({'error': str(e)}), 500



if __name__ == '__main__':
    app.run(debug=True, port=5000)