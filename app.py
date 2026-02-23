from flask import Flask, render_template, request, jsonify, session
import numpy as np
import pickle
import pandas as pd
import os
import io
from datetime import datetime

app = Flask(__name__)
app.config['SECRET_KEY'] = 'bigmart-ultra-secret-key-2024'

# Load trained model
with open("BigMart_Sales_Model.pkl", "rb") as file:
    model = pickle.load(file)

# Feature columns (must match training columns in order and type)
feature_names = [
    'Item_Weight', 'Item_Fat_Content', 'Item_Visibility', 'Item_MRP',
    'Outlet_Size', 'Outlet_Location_Type', 'Outlet_Type', 'Outlet_Age',
    'Item_Type_Breads', 'Item_Type_Breakfast', 'Item_Type_Canned',
    'Item_Type_Dairy', 'Item_Type_Frozen Foods',
    'Item_Type_Fruits and Vegetables', 'Item_Type_Hard Drinks',
    'Item_Type_Health and Hygiene', 'Item_Type_Household', 'Item_Type_Meat',
    'Item_Type_Others', 'Item_Type_Seafood', 'Item_Type_Snack Foods',
    'Item_Type_Soft Drinks', 'Item_Type_Starchy Foods',
    'Item_Identifier_Categories_FD', 'Item_Identifier_Categories_NC',
    'Outlet_Identifier_OUT013', 'Outlet_Identifier_OUT017',
    'Outlet_Identifier_OUT018', 'Outlet_Identifier_OUT019',
    'Outlet_Identifier_OUT027', 'Outlet_Identifier_OUT035',
    'Outlet_Identifier_OUT045', 'Outlet_Identifier_OUT046',
    'Outlet_Identifier_OUT049'
]

ITEM_TYPE_KEYS = [
    'item_type_breads', 'item_type_breakfast', 'item_type_canned',
    'item_type_dairy', 'item_type_frozen_foods', 'item_type_fruits_vegetables',
    'item_type_hard_drinks', 'item_type_health_hygiene', 'item_type_household',
    'item_type_meat', 'item_type_others', 'item_type_seafood',
    'item_type_snack_foods', 'item_type_soft_drinks', 'item_type_starchy_foods'
]

IDENTIFIER_KEYS = [
    'item_identifier_fd', 'item_identifier_nc',
    'outlet_identifier_out013', 'outlet_identifier_out017',
    'outlet_identifier_out018', 'outlet_identifier_out019',
    'outlet_identifier_out027', 'outlet_identifier_out035',
    'outlet_identifier_out045', 'outlet_identifier_out046',
    'outlet_identifier_out049'
]

ITEM_TYPE_LABELS = {
    'item_type_breads': 'Breads', 'item_type_breakfast': 'Breakfast',
    'item_type_canned': 'Canned', 'item_type_dairy': 'Dairy',
    'item_type_frozen_foods': 'Frozen Foods', 'item_type_fruits_vegetables': 'Fruits & Veg',
    'item_type_hard_drinks': 'Hard Drinks', 'item_type_health_hygiene': 'Health & Hygiene',
    'item_type_household': 'Household', 'item_type_meat': 'Meat',
    'item_type_others': 'Others', 'item_type_seafood': 'Seafood',
    'item_type_snack_foods': 'Snack Foods', 'item_type_soft_drinks': 'Soft Drinks',
    'item_type_starchy_foods': 'Starchy Foods'
}

OUTLET_TYPE_LABELS = {
    '0': 'Grocery Store', '1': 'Supermarket Type1',
    '2': 'Supermarket Type2', '3': 'Supermarket Type3'
}

FAT_LABELS = {'0': 'Low Fat', '1': 'Regular'}
SIZE_LABELS = {'1': 'Small', '2': 'Medium', '3': 'High'}
LOCATION_LABELS = {'0': 'Tier 1', '1': 'Tier 2', '2': 'Tier 3'}


def build_feature_vector(data):
    """Build the 34-feature vector from a flat data dict."""
    features = []
    features.extend([
        float(data['item_weight']),
        int(data['item_fat_content']),
        float(data['item_visibility']),
        float(data['item_mrp']),
        int(data['outlet_size']),
        int(data['outlet_location_type']),
        int(data['outlet_type']),
        float(data['outlet_age'])
    ])
    for key in ITEM_TYPE_KEYS:
        features.append(1 if data.get(key, False) else 0)
    for key in IDENTIFIER_KEYS:
        features.append(1 if data.get(key, False) else 0)
    return features


def get_item_type_label(data):
    return next((v for k, v in ITEM_TYPE_LABELS.items() if data.get(k, False)), 'Unknown')


# ─── Routes ──────────────────────────────────────────────────────────────────

@app.route('/')
def home():
    return render_template('home.html')


@app.route('/about')
def about():
    return render_template('about.html')


@app.route('/predict')
def predict_page():
    return render_template('predict.html')


@app.route('/batch')
def batch_page():
    return render_template('batch.html')


# ─── Single Prediction ────────────────────────────────────────────────────────

@app.route('/predict_sales', methods=['POST'])
def predict_sales():
    try:
        data = request.get_json()

        # Validate required numeric fields
        required = {
            'item_weight': 'Item Weight',
            'item_visibility': 'Item Visibility',
            'item_mrp': 'Item MRP',
            'outlet_age': 'Outlet Age',
            'item_fat_content': 'Item Fat Content',
            'outlet_size': 'Outlet Size',
            'outlet_location_type': 'Outlet Location Type',
            'outlet_type': 'Outlet Type'
        }
        field_errors = {}
        for key, label in required.items():
            if data.get(key) is None or str(data.get(key, '')).strip() == '':
                field_errors[key] = f'{label} is required.'
        if field_errors:
            return jsonify({'success': False, 'error': 'Validation failed', 'field_errors': field_errors}), 400

        # Range validation
        if not (0 <= float(data['item_visibility']) <= 1):
            return jsonify({'success': False, 'error': 'Item Visibility must be between 0 and 1',
                            'field_errors': {'item_visibility': 'Must be between 0 and 1'}}), 400
        if float(data['item_mrp']) <= 0:
            return jsonify({'success': False, 'error': 'Item MRP must be positive',
                            'field_errors': {'item_mrp': 'Must be greater than 0'}}), 400

        features = build_feature_vector(data)
        input_df = pd.DataFrame([features], columns=feature_names)
        prediction = float(model.predict(input_df)[0])

        # Store in session history
        if 'history' not in session:
            session['history'] = []

        entry = {
            'timestamp': datetime.now().strftime('%d %b, %H:%M'),
            'item_type': get_item_type_label(data),
            'mrp': round(float(data.get('item_mrp', 0)), 2),
            'outlet_type': OUTLET_TYPE_LABELS.get(str(data.get('outlet_type', '0')), 'Unknown'),
            'fat': FAT_LABELS.get(str(data.get('item_fat_content', '0')), 'Low Fat'),
            'outlet_size': SIZE_LABELS.get(str(data.get('outlet_size', '1')), 'Small'),
            'location': LOCATION_LABELS.get(str(data.get('outlet_location_type', '0')), 'Tier 1'),
            'prediction': round(prediction, 2),
            'prediction_str': f'₹{prediction:.2f}'
        }
        history = session.get('history', [])
        history.insert(0, entry)
        session['history'] = history[:5]
        session.modified = True

        return jsonify({
            'success': True,
            'prediction': f'₹{prediction:.2f}',
            'prediction_value': prediction
        })

    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 400


# ─── History API ─────────────────────────────────────────────────────────────

@app.route('/api/history')
def get_history():
    return jsonify({'history': session.get('history', [])})


@app.route('/api/clear_history', methods=['POST'])
def clear_history():
    session['history'] = []
    session.modified = True
    return jsonify({'success': True})


# ─── Batch Prediction ─────────────────────────────────────────────────────────

@app.route('/batch_predict', methods=['POST'])
def batch_predict():
    try:
        if 'file' not in request.files:
            return jsonify({'success': False, 'error': 'No file uploaded'}), 400

        file = request.files['file']
        if file.filename == '' or not file.filename.lower().endswith('.csv'):
            return jsonify({'success': False, 'error': 'Please upload a valid .csv file'}), 400

        content = file.read().decode('utf-8')
        df = pd.read_csv(io.StringIO(content))

        # Normalize column names to lowercase with underscores
        df.columns = [c.strip().lower().replace(' ', '_') for c in df.columns]

        results = []
        errors = []

        for idx, row in df.iterrows():
            try:
                row_dict = row.to_dict()

                def get_val(key, default=0):
                    return row_dict.get(key, default)

                data = {
                    'item_weight':          get_val('item_weight'),
                    'item_fat_content':     get_val('item_fat_content'),
                    'item_visibility':      get_val('item_visibility'),
                    'item_mrp':             get_val('item_mrp'),
                    'outlet_size':          get_val('outlet_size', 1),
                    'outlet_location_type': get_val('outlet_location_type'),
                    'outlet_type':          get_val('outlet_type'),
                    'outlet_age':           get_val('outlet_age', 10),
                }
                for key in ITEM_TYPE_KEYS:
                    raw = get_val(key, 0)
                    data[key] = bool(int(float(raw))) if pd.notna(raw) else False
                for key in IDENTIFIER_KEYS:
                    raw = get_val(key, 0)
                    data[key] = bool(int(float(raw))) if pd.notna(raw) else False

                features = build_feature_vector(data)
                input_df = pd.DataFrame([features], columns=feature_names)
                pred = float(model.predict(input_df)[0])

                result_row = row.to_dict()
                result_row['Predicted_Sales (INR)'] = round(pred, 2)
                results.append(result_row)

            except Exception as row_err:
                errors.append({'row': idx + 2, 'error': str(row_err)})

        if not results:
            return jsonify({'success': False,
                            'error': f'No rows could be processed. Errors: {errors}'}), 400

        # Build downloadable CSV
        result_df = pd.DataFrame(results)
        out = io.StringIO()
        result_df.to_csv(out, index=False)

        predictions = [r.get('Predicted_Sales (INR)', 0) for r in results]

        return jsonify({
            'success': True,
            'total_rows': len(results),
            'errors': errors,
            'csv_data': out.getvalue(),
            'predictions': predictions,
            'columns': list(result_df.columns),
            'preview': results[:10]
        })

    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 400


if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)